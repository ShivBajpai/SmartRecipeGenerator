import { Link } from 'react-router-dom'
import Button from './Button'

/**
 * Clean placeholder layout shared by all six module pages until
 * each feature is implemented and connected to the backend API.
 */
function ModulePlaceholder({ module }) {
  const isSage = module.accent === 'sage'
  const badgeClasses = isSage
    ? 'bg-sage-light text-sage-dark border-sage/20'
    : 'bg-apricot-light text-apricot-dark border-apricot/20'
  const dotClasses = isSage ? 'bg-sage' : 'bg-apricot'

  return (
    <section className="mx-auto max-w-3xl">
      <div className="rounded-3xl border border-sand bg-white p-6 shadow-sm sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span
            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-semibold uppercase tracking-wider ${badgeClasses}`}
          >
            <span className={`h-2 w-2 rounded-full ${dotClasses}`} />
            Module {module.number}
          </span>

          <span className="rounded-full bg-cream-dark px-3 py-1 text-xs font-medium text-ink-muted">
            Placeholder Page
          </span>
        </div>

        <h1 className="mt-5 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          {module.title}
        </h1>

        <p className="mt-3 text-base leading-relaxed text-ink-muted sm:text-lg">
          {module.summary}
        </p>

        <div className="mt-8 rounded-2xl border border-sand/80 bg-cream/70 p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-ink">Planned features</h2>
          <ul className="mt-3 space-y-2.5 text-sm text-ink-muted sm:text-base">
            {module.plannedFeatures.map((feature) => (
              <li key={feature} className="flex items-start gap-3">
                <span
                  className={`mt-2 h-2 w-2 shrink-0 rounded-full ${dotClasses}`}
                  aria-hidden="true"
                />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 rounded-2xl border border-dashed border-sand bg-white px-5 py-4 text-sm text-ink-muted">
          This module screen is scaffolded and ready for development. No mock data or
          backend endpoints are connected yet.
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link to="/">
            <Button variant="primary">Back to Overview</Button>
          </Link>
          <Link to="/dashboard">
            <Button variant="outline">Go to Dashboard</Button>
          </Link>
        </div>
      </div>
    </section>
  )
}

export default ModulePlaceholder
