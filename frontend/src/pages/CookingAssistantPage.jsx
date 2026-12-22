import { Link, useLocation } from 'react-router-dom'
import Button from '../components/Button'
import { ArrowLeftIcon, ChefHatIcon } from '../components/Icons'
import ModulePlaceholder from '../components/ModulePlaceholder'
import { MODULES } from '../utilities/navigation'

function CookingAssistantPage() {
  const location = useLocation()
  const activeRecipe = location.state?.recipe || null
  const module = MODULES.find((item) => item.id === 'assistant')

  return (
    <div className="space-y-5">
      {activeRecipe && (
        <section className="mx-auto max-w-2xl rounded-2xl border border-sage/25 bg-sage-light/70 p-4 shadow-[var(--shadow-card)] sm:px-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-sage-dark shadow-xs">
                <ChefHatIcon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-sage-dark">
                  Queued for Cooking Assistant
                </p>
                <p className="truncate font-display text-base font-bold text-ink">
                  {activeRecipe.title}
                </p>
                <p className="text-xs text-ink-muted">
                  {activeRecipe.servings || activeRecipe.baseServings || 2} servings ·{' '}
                  {(activeRecipe.prepTimeMinutes || 0) + (activeRecipe.cookTimeMinutes || 0)} min total
                </p>
              </div>
            </div>
            <Link to="/recipes" className="shrink-0">
              <Button variant="outline" size="sm">
                <ArrowLeftIcon className="h-3.5 w-3.5" />
                <span>Back to Recipes</span>
              </Button>
            </Link>
          </div>
        </section>
      )}
      <ModulePlaceholder module={module} />
    </div>
  )
}

export default CookingAssistantPage
