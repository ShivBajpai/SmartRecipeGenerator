import { Link, useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import {
  CheckCircleIcon,
  ChefHatIcon,
  ClockIcon,
  HistoryIcon,
  PlayIcon,
  RotateCcwIcon,
  SparklesIcon,
  TrashIcon,
} from '../components/Icons'
import RecipeImage from '../components/RecipeImage'
import { useCookingProgress } from '../hooks/useCookingProgress'
import { useRecentRecipes } from '../hooks/useRecentRecipes'

function formatRelativeDate(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * Cooking History page reusing the single useCookingProgress session store
 * (completed & in-progress recipes) alongside useRecentRecipes (recently viewed).
 */
function CookingHistoryPage() {
  const navigate = useNavigate()
  const {
    inProgressSessions,
    completedSessions,
    removeSession,
  } = useCookingProgress()
  const { recentRecipes } = useRecentRecipes()

  const hasAnySessions = inProgressSessions.length > 0 || completedSessions.length > 0

  function openInAssistant(recipe) {
    navigate('/assistant', { state: { recipe } })
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-[2.15rem]">
            Cooking History
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-muted sm:text-[15px]">
            Resume unfinished dishes, revisit completed meals, and track recipes you explored.
          </p>
        </div>

        <Link to="/assistant" className="shrink-0">
          <Button variant="primary" size="md">
            <ChefHatIcon className="h-4 w-4" />
            <span>Open Cooking Assistant</span>
          </Button>
        </Link>
      </section>

      {/* Summary strip */}
      <section className="grid gap-3.5 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-2xl border border-sand bg-white px-5 py-4 shadow-[var(--shadow-card)]">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-ink-subtle">
              Completed Dishes
            </p>
            <p className="mt-1 font-display text-3xl font-bold text-ink">
              {completedSessions.length}
            </p>
          </div>
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-sage-light text-sage-dark">
            <CheckCircleIcon className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-sand bg-white px-5 py-4 shadow-[var(--shadow-card)]">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-ink-subtle">
              In Progress
            </p>
            <p className="mt-1 font-display text-3xl font-bold text-ink">
              {inProgressSessions.length}
            </p>
          </div>
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-apricot-light text-apricot-dark">
            <ClockIcon className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-sand bg-white px-5 py-4 shadow-[var(--shadow-card)]">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-ink-subtle">
              Recently Viewed
            </p>
            <p className="mt-1 font-display text-3xl font-bold text-ink">
              {recentRecipes.length}
            </p>
          </div>
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-cream-dark text-ink-muted">
            <HistoryIcon className="h-5 w-5" />
          </span>
        </div>
      </section>

      {/* In-progress sessions */}
      {inProgressSessions.length > 0 && (
        <section aria-labelledby="in-progress-heading" className="space-y-4">
          <h2 id="in-progress-heading" className="text-xl font-bold text-ink">
            Unfinished Recipes
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {inProgressSessions.map((session) => {
              const completed = session.completedStepIndexes?.length || 0
              const total = session.totalSteps || session.recipe?.steps?.length || 0
              const pct = total > 0 ? Math.round((completed / total) * 100) : 0
              return (
                <article
                  key={session.recipeId}
                  className="flex flex-col overflow-hidden rounded-3xl border border-apricot/25 bg-white shadow-[var(--shadow-card)]"
                >
                  <div className="relative h-36 w-full overflow-hidden border-b border-sand/60">
                    <RecipeImage
                      src={session.recipe?.image}
                      alt={session.recipe?.title}
                      cuisine={session.recipe?.cuisine}
                    />
                    <span className="absolute top-3 left-3 rounded-full bg-apricot px-2.5 py-0.5 text-[11px] font-semibold text-white">
                      In Progress · {pct}%
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <h3 className="font-display text-lg font-bold text-ink line-clamp-1">
                      {session.recipe?.title}
                    </h3>
                    <p className="mt-1 text-xs text-ink-muted">
                      {completed}/{total} steps · {session.servings} servings ·{' '}
                      {formatRelativeDate(session.updatedAt)}
                    </p>
                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-cream-dark">
                      <div
                        className="h-full rounded-full bg-apricot"
                        style={{ width: `${Math.max(pct, 6)}%` }}
                      />
                    </div>
                    <div className="mt-auto flex items-center gap-2 pt-4">
                      <Button
                        variant="primary"
                        size="sm"
                        fullWidth
                        onClick={() => openInAssistant(session.recipe)}
                      >
                        <PlayIcon className="h-3.5 w-3.5" />
                        <span>Resume</span>
                      </Button>
                      <button
                        type="button"
                        onClick={() => removeSession(session.recipeId)}
                        aria-label={`Remove ${session.recipe?.title} from history`}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-sand bg-white text-ink-subtle hover:border-danger/30 hover:bg-danger-light hover:text-danger cursor-pointer"
                      >
                        <TrashIcon className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      )}

      {/* Completed sessions */}
      {completedSessions.length > 0 && (
        <section aria-labelledby="completed-heading" className="space-y-4">
          <h2 id="completed-heading" className="text-xl font-bold text-ink">
            Completed Recipes
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {completedSessions.map((session) => (
              <article
                key={session.recipeId}
                className="flex flex-col overflow-hidden rounded-3xl border border-sage/25 bg-white shadow-[var(--shadow-card)]"
              >
                <div className="relative h-36 w-full overflow-hidden border-b border-sand/60">
                  <RecipeImage
                    src={session.recipe?.image}
                    alt={session.recipe?.title}
                    cuisine={session.recipe?.cuisine}
                  />
                  <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-sage px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    <CheckCircleIcon className="h-3 w-3" />
                    Completed
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <h3 className="font-display text-lg font-bold text-ink line-clamp-1">
                    {session.recipe?.title}
                  </h3>
                  <p className="mt-1 text-xs text-ink-muted">
                    {session.recipe?.cuisine} · {session.servings} servings · Finished{' '}
                    {formatRelativeDate(session.completedAt || session.updatedAt)}
                  </p>
                  <div className="mt-auto flex items-center gap-2 pt-4">
                    <Button
                      variant="outline"
                      size="sm"
                      fullWidth
                      onClick={() => openInAssistant(session.recipe)}
                    >
                      <RotateCcwIcon className="h-3.5 w-3.5" />
                      <span>Cook Again</span>
                    </Button>
                    <button
                      type="button"
                      onClick={() => removeSession(session.recipeId)}
                      aria-label={`Remove ${session.recipe?.title} from history`}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-sand bg-white text-ink-subtle hover:border-danger/30 hover:bg-danger-light hover:text-danger cursor-pointer"
                    >
                      <TrashIcon className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Empty state if no cooking sessions yet */}
      {!hasAnySessions && (
        <section className="rounded-3xl border border-dashed border-sand-strong/70 bg-white px-6 py-12 text-center shadow-[var(--shadow-card)]">
          <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-sage-light text-sage-dark">
            <HistoryIcon className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-xl font-bold text-ink">
            No cooking sessions yet
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted">
            Start cooking any dish in the Smart Cooking Assistant to save progress,
            resume later, and keep a log of completed meals here.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <Link to="/assistant">
              <Button variant="primary">
                <ChefHatIcon className="h-4 w-4" />
                <span>Start Cooking</span>
              </Button>
            </Link>
            <Link to="/recipes">
              <Button variant="outline">
                <SparklesIcon className="h-4 w-4 text-apricot" />
                <span>Generate Recipes</span>
              </Button>
            </Link>
          </div>
        </section>
      )}

      {/* Recently Viewed Recipes (reuses useRecentRecipes) */}
      {recentRecipes.length > 0 && (
        <section aria-labelledby="viewed-history-heading" className="space-y-4">
          <h2 id="viewed-history-heading" className="text-xl font-bold text-ink">
            Recently Viewed Recipes
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recentRecipes.map((recipe) => (
              <Link
                key={`recent-${recipe.id}`}
                to="/recipes"
                className="group flex items-center gap-3.5 rounded-2xl border border-sand bg-white p-3 shadow-[var(--shadow-card)] transition-all hover:border-sand-strong hover:shadow-[var(--shadow-card-hover)]"
              >
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-sand/60">
                  <RecipeImage
                    src={recipe.image}
                    alt={recipe.title}
                    cuisine={recipe.cuisine}
                  />
                </div>
                <div className="min-w-0">
                  <h3 className="truncate font-display text-sm font-bold text-ink group-hover:text-sage-dark">
                    {recipe.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {recipe.cuisine} ·{' '}
                    {(recipe.prepTimeMinutes || 0) + (recipe.cookTimeMinutes || 0)} min
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-ink-subtle">
                    Viewed {formatRelativeDate(recipe.viewedAt)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

export default CookingHistoryPage
