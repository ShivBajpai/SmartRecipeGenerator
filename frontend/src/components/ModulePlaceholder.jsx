import { Link } from 'react-router-dom'
import Button from './Button'
import { NavIcon } from './Icons'

/**
 * Clean placeholder layout shared by upcoming module and personal pages
 * until each feature is implemented and connected to the backend API.
 * Clean placeholder layout shared by module and personal pages until
 * each feature is implemented and connected to the backend API.
 */
function ModulePlaceholder({ module }) {
  const isSage = module.accent === 'sage'
  const badgeClasses = isSage
    ? 'bg-sage-light text-sage-dark border-sage/15'
    : 'bg-apricot-light text-apricot-dark border-apricot/15'
  const dotClasses = isSage ? 'bg-sage' : 'bg-apricot'
  const iconBoxClasses = isSage
    ? 'bg-sage-light text-sage-dark'
    : 'bg-apricot-light text-apricot-dark'
  const badgeText = module.badgeLabel || `Module ${module.number}`

  return (
    <section className="mx-auto max-w-2xl">
      <div className="rounded-3xl border border-sand bg-white p-6 shadow-[var(--shadow-card)] sm:p-9">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-wider ${badgeClasses}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${dotClasses}`} />
            <span className={`h-2 w-2 rounded-full ${dotClasses}`} />
            {badgeText}
          </span>

          <span className="rounded-full bg-cream-dark px-2.5 py-1 text-[11px] font-medium text-ink-muted">
            Coming Next
          </span>
        </div>

        <div className="mt-6 flex items-start gap-4">
          {module.icon && (
            <span
              className={`hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl sm:inline-flex ${iconBoxClasses}`}
            >
              <NavIcon name={module.icon} className="h-6 w-6" />
            </span>
          )}
          <div className="min-w-0">
            <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-[2.15rem]">
              {module.title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted sm:text-base">
            <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              {module.title}
            </h1>
            <p className="mt-2.5 text-base leading-relaxed text-ink-muted sm:text-lg">
              {module.summary}
            </p>
          </div>
        </div>

        <div className="mt-7 rounded-2xl border border-sand/80 bg-cream/70 p-5">
          <h2 className="text-base font-bold text-ink">Planned capabilities</h2>
          <ul className="mt-3 space-y-2 text-sm text-ink-muted">
            {module.plannedFeatures.map((feature) => (
              <li key={feature} className="flex items-start gap-3">
                <span
                  className={`mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full ${dotClasses}`}
                  aria-hidden="true"
                />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-5 rounded-xl border border-dashed border-sand bg-cream/35 px-4 py-3 text-xs text-ink-subtle">
          This screen is scaffolded and ready for development. No backend APIs are connected yet.
        </p>
        <div className="mt-6 rounded-2xl border border-dashed border-sand bg-white px-5 py-4 text-sm text-ink-muted">
          This screen is scaffolded and ready for the next development step. No backend
          APIs are connected yet.
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-2.5">
          <Link to="/">
            <Button variant="primary">Back to Dashboard</Button>
          </Link>
          <Link to="/ingredients">
            <Button variant="outline">My Ingredients</Button>
          </Link>
          {module.path !== '/recipes' && (
            <Link to="/recipes">
              <Button variant="outline">Generate Recipe</Button>
            </Link>
          )}
        </div>
      </div>
    </section>
  )
}

export default ModulePlaceholder
