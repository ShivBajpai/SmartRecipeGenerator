import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { scaleRecipeQuantity } from '../services/recipeService'
import Button from './Button'
import {
  CheckCircleIcon,
  CheckIcon,
  ChefHatIcon,
  ClockIcon,
  CloseIcon,
  FavouritesIcon,
  HeartFilledIcon,
  MinusIcon,
  PlusIcon,
  UsersIcon,
  XCircleIcon,
} from './Icons'
import RecipeImage from './RecipeImage'

/**
 * Full-featured recipe detail modal displaying hero photography, metadata,
 * interactive serving scaler, available vs. missing ingredients, checkable
 * step-by-step cooking instructions, Save to Favourites, and Start Cooking CTA.
 */
/**
 * Inner dialog body mounted fresh (via key) per recipe so servings and step
 * checkmarks initialize cleanly without synchronous setState in an effect.
 */
function RecipeDetailBody({ recipe, onClose, isSaved, onToggleFavourite }) {
  const navigate = useNavigate()
  const [servings, setServings] = useState(
    () => recipe.servings || recipe.baseServings || 2,
  )
  const [completedSteps, setCompletedSteps] = useState(() => new Set())

  const baseServings = recipe.baseServings || 2
  const scaleFactor = servings / baseServings

  const { availableList, missingList, hasMatchBreakdown } = useMemo(() => {
    const ingredients = recipe.ingredients || []
    const availSet = new Set(
      (recipe.availableIngredients || []).map((name) => name.toLowerCase()),
    )
    const missSet = new Set(
      (recipe.missingIngredients || []).map((name) => name.toLowerCase()),
    )
    const hasBreakdown = availSet.size > 0 || missSet.size > 0

    const scaled = ingredients.map((item) => ({
      ...item,
      scaledQuantity: scaleRecipeQuantity(item.quantity, scaleFactor),
    }))

    if (!hasBreakdown) {
      return { availableList: [], missingList: scaled, hasMatchBreakdown: false }
    }

    return {
      availableList: scaled.filter((item) =>
        availSet.has(item.name.toLowerCase()),
      ),
      missingList: scaled.filter(
        (item) => !availSet.has(item.name.toLowerCase()),
      ),
      hasMatchBreakdown: true,
    }
  }, [recipe, scaleFactor])

  const totalTime = (recipe.prepTimeMinutes || 0) + (recipe.cookTimeMinutes || 0)

  function toggleStep(stepIndex) {
    setCompletedSteps((prev) => {
      const next = new Set(prev)
      if (next.has(stepIndex)) {
        next.delete(stepIndex)
      } else {
        next.add(stepIndex)
      }
      return next
    })
  }

  function handleStartCooking() {
    onClose()
    navigate('/assistant', {
      state: {
        recipe: {
          ...recipe,
          servings,
        },
      },
    })
  }

  return (
    <div className="relative z-10 flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-sand bg-white shadow-[var(--shadow-modal)] sm:rounded-3xl animate-fade-up">
        {/* Scrollable inner body so hero scrolls elegantly */}
        <div className="flex-1 overflow-y-auto">
          {/* Hero photo header */}
          <div className="relative h-60 w-full sm:h-72">
            <RecipeImage
              src={recipe.image}
              alt={recipe.title}
              cuisine={recipe.cuisine}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/25 to-ink/25"
            />

            {/* Top controls */}
            <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {recipe.source === 'demo' && (
                  <span className="rounded-full border border-white/30 bg-ink/55 px-3 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-white backdrop-blur-sm">
                    Sample Recipe · Demo Mode
                  </span>
                )}
                {Number.isFinite(recipe.matchPercentage) && (
                  <span className="rounded-full bg-sage px-3 py-1 text-[11px] font-semibold text-white shadow-sm">
                    {recipe.matchPercentage}% pantry match
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close recipe details"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/40 bg-white/90 text-ink shadow-sm backdrop-blur-sm transition-colors hover:bg-white cursor-pointer"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>

            {/* Bottom title overlay */}
            <div className="absolute inset-x-5 bottom-5 sm:inset-x-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-white/92 px-2.5 py-0.5 text-[11px] font-semibold text-ink">
                  {recipe.cuisine}
                </span>
                <span className="rounded-full bg-sage-light/95 px-2.5 py-0.5 text-[11px] font-semibold text-sage-dark">
                  {recipe.dietary}
                </span>
                <span className="rounded-full bg-apricot-light/95 px-2.5 py-0.5 text-[11px] font-semibold text-apricot-dark">
                  {recipe.difficulty}
                </span>
              </div>
              <h2
                id="recipe-detail-title"
                className="mt-2.5 font-display text-2xl font-bold leading-tight text-white sm:text-3xl"
              >
                {recipe.title}
              </h2>
            </div>
          </div>

          {/* Content area */}
          <div className="space-y-7 p-5 sm:p-7">
            {/* Description */}
            <p className="text-sm leading-relaxed text-ink-muted sm:text-[15.5px]">
              {recipe.description}
            </p>

            {/* Quick metadata + interactive serving scaler */}
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-sand bg-cream/65 p-4 sm:grid-cols-4">
              <div className="flex flex-col">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                  <ClockIcon className="h-3.5 w-3.5 text-sage" />
                  Prep Time
                </span>
                <span className="mt-1 font-display text-lg font-bold text-ink">
                  {recipe.prepTimeMinutes} min
                </span>
              </div>

              <div className="flex flex-col">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                  <ClockIcon className="h-3.5 w-3.5 text-apricot" />
                  Cook Time
                </span>
                <span className="mt-1 font-display text-lg font-bold text-ink">
                  {recipe.cookTimeMinutes} min
                </span>
              </div>

              <div className="flex flex-col">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                  <ChefHatIcon className="h-3.5 w-3.5 text-ink-subtle" />
                  Total Time
                </span>
                <span className="mt-1 font-display text-lg font-bold text-ink">
                  {totalTime} min
                </span>
              </div>

              <div className="flex flex-col">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                  <UsersIcon className="h-3.5 w-3.5 text-sage" />
                  Servings
                </span>
                <div className="mt-1 inline-flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setServings((s) => Math.max(1, s - 1))}
                    aria-label="Decrease servings"
                    className="inline-flex h-6 w-6 items-center justify-center rounded-lg border border-sand bg-white text-ink hover:bg-cream-dark cursor-pointer"
                  >
                    <MinusIcon className="h-3 w-3" />
                  </button>
                  <span className="min-w-[1.5rem] text-center font-display text-lg font-bold text-ink">
                    {servings}
                  </span>
                  <button
                    type="button"
                    onClick={() => setServings((s) => Math.min(12, s + 1))}
                    aria-label="Increase servings"
                    className="inline-flex h-6 w-6 items-center justify-center rounded-lg border border-sand bg-white text-ink hover:bg-cream-dark cursor-pointer"
                  >
                    <PlusIcon className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>

            {/* Ingredients section */}
            <section aria-labelledby="recipe-ingredients-heading">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3
                  id="recipe-ingredients-heading"
                  className="text-xl font-bold text-ink"
                >
                  Ingredients
                </h3>
                <span className="text-xs font-medium text-ink-subtle">
                  Scaled for {servings} {servings === 1 ? 'serving' : 'servings'}
                </span>
              </div>

              {hasMatchBreakdown ? (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {/* Available ingredients */}
                  <div className="rounded-2xl border border-sage/25 bg-sage-light/45 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="inline-flex items-center gap-1.5 text-sm font-bold text-sage-dark">
                        <CheckCircleIcon className="h-4 w-4" />
                        <span>Available ({availableList.length})</span>
                      </h4>
                      <span className="text-[11px] font-medium text-sage-dark/80">
                        In your selection
                      </span>
                    </div>
                    {availableList.length > 0 ? (
                      <ul className="mt-3 space-y-2 text-sm">
                        {availableList.map((item) => (
                          <li
                            key={`avail-${item.name}`}
                            className="flex items-start justify-between gap-2 text-ink"
                          >
                            <span className="inline-flex items-start gap-2">
                              <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage" />
                              <span className="font-medium">{item.name}</span>
                            </span>
                            <span className="shrink-0 text-xs font-semibold text-sage-dark">
                              {item.scaledQuantity} {item.unit}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-3 text-xs text-ink-muted">
                        None of your selected ingredients match directly.
                      </p>
                    )}
                  </div>

                  {/* Missing ingredients */}
                  <div className="rounded-2xl border border-apricot/25 bg-apricot-light/55 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="inline-flex items-center gap-1.5 text-sm font-bold text-apricot-dark">
                        <XCircleIcon className="h-4 w-4" />
                        <span>Missing ({missingList.length})</span>
                      </h4>
                      <span className="text-[11px] font-medium text-apricot-dark/80">
                        Check pantry or shop
                      </span>
                    </div>
                    {missingList.length > 0 ? (
                      <ul className="mt-3 space-y-2 text-sm">
                        {missingList.map((item) => (
                          <li
                            key={`miss-${item.name}`}
                            className="flex items-start justify-between gap-2 text-ink"
                          >
                            <span className="inline-flex items-start gap-2">
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-apricot" />
                              <span>{item.name}</span>
                            </span>
                            <span className="shrink-0 text-xs font-semibold text-apricot-dark">
                              {item.scaledQuantity} {item.unit}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-3 text-xs font-medium text-sage-dark">
                        You have every ingredient needed for this dish!
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <ul className="mt-4 grid gap-2 rounded-2xl border border-sand bg-cream/50 p-4 sm:grid-cols-2">
                  {(recipe.ingredients || []).map((item) => (
                    <li
                      key={item.name}
                      className="flex items-center justify-between gap-2 rounded-xl bg-white px-3.5 py-2 text-sm border border-sand/60"
                    >
                      <span className="font-medium text-ink">{item.name}</span>
                      <span className="shrink-0 text-xs font-semibold text-ink-muted">
                        {scaleRecipeQuantity(item.quantity, scaleFactor)} {item.unit}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Step-by-step instructions */}
            <section aria-labelledby="recipe-steps-heading">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3
                  id="recipe-steps-heading"
                  className="text-xl font-bold text-ink"
                >
                  Step-by-Step Instructions
                </h3>
                <span className="text-xs font-medium text-ink-subtle">
                  {completedSteps.size} / {(recipe.steps || []).length} steps checked
                </span>
              </div>

              <ol className="mt-4 space-y-3">
                {(recipe.steps || []).map((step, index) => {
                  const isDone = completedSteps.has(index)
                  return (
                    <li key={`${recipe.id}-step-${index}`}>
                      <button
                        type="button"
                        onClick={() => toggleStep(index)}
                        className={[
                          'flex w-full items-start gap-3.5 rounded-2xl border p-4 text-left transition-all cursor-pointer',
                          isDone
                            ? 'border-sage/30 bg-sage-light/45'
                            : 'border-sand bg-white hover:border-sand-strong hover:bg-cream/40',
                        ].join(' ')}
                      >
                        <span
                          className={[
                            'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors',
                            isDone
                              ? 'bg-sage text-white'
                              : 'bg-cream-dark text-ink-muted',
                          ].join(' ')}
                        >
                          {isDone ? <CheckIcon className="h-3.5 w-3.5" /> : index + 1}
                        </span>
                        <span
                          className={[
                            'pt-0.5 text-sm leading-relaxed sm:text-[15px]',
                            isDone ? 'text-ink-muted line-through' : 'text-ink',
                          ].join(' ')}
                        >
                          {step}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ol>
            </section>
          </div>
        </div>

        {/* Sticky action footer */}
        <div className="flex shrink-0 flex-col-reverse gap-2.5 border-t border-sand/80 bg-cream/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <Button
            variant={isSaved ? 'outline' : 'ghost'}
            onClick={() => onToggleFavourite(recipe)}
            className={isSaved ? 'border-apricot/40 text-apricot-dark' : 'text-ink-muted hover:text-apricot-dark'}
          >
            {isSaved ? (
              <HeartFilledIcon className="h-4 w-4 text-apricot" />
            ) : (
              <FavouritesIcon className="h-4 w-4" />
            )}
            <span>{isSaved ? 'Saved in Favourites' : 'Save to Favourites'}</span>
          </Button>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
            <Button variant="primary" onClick={handleStartCooking}>
              <ChefHatIcon className="h-4 w-4" />
              <span>Start Cooking</span>
            </Button>
          </div>
        </div>
      </div>
  )
}

/**
 * Full-featured recipe detail modal displaying hero photography, metadata,
 * interactive serving scaler, available vs. missing ingredients, checkable
 * step-by-step cooking instructions, Save to Favourites, and Start Cooking CTA.
 */
function RecipeDetailModal({
  recipe,
  isOpen,
  onClose,
  isSaved = false,
  onToggleFavourite,
}) {
  useEffect(() => {
    if (!isOpen) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onClose])

  if (!isOpen || !recipe) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4 lg:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recipe-detail-title"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-ink/45 backdrop-blur-[3px] transition-opacity"
        aria-hidden="true"
      />
      <RecipeDetailBody
        key={recipe.id}
        recipe={recipe}
        onClose={onClose}
        isSaved={isSaved}
        onToggleFavourite={onToggleFavourite}
      />
    </div>
  )
}

export default RecipeDetailModal
