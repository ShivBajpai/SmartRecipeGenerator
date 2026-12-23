import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Button from '../components/Button'
import ConfirmDialog from '../components/ConfirmDialog'
import CookingChatAssistant from '../components/CookingChatAssistant'
import CookingStepView from '../components/CookingStepView'
import CookingTimer from '../components/CookingTimer'
import {
  ArrowLeftIcon,
  ChefHatIcon,
  ClockIcon,
  HistoryIcon,
  PlayIcon,
  SparklesIcon,
  UsersIcon,
} from '../components/Icons'
import IngredientSubstitutionPanel from '../components/IngredientSubstitutionPanel'
import RecipeImage from '../components/RecipeImage'
import ServingAdjuster from '../components/ServingAdjuster'
import { useCookingProgress } from '../hooks/useCookingProgress'
import { useCookingTimer } from '../hooks/useCookingTimer'
import { useFavourites } from '../hooks/useFavourites'
import { useIngredients } from '../hooks/useIngredients'
import { useUserProfile } from '../hooks/useUserProfile'
import { discoverPantryRecipes } from '../services/recipeService'
import {
  calculateScaledQuantity,
  detectStepDuration,
} from '../utilities/cookingAssistantHelpers'

/**
 * Interactive Cooking Workspace mounted with a fresh `key` per active recipe
 * so local step/serving state initializes cleanly from saved progress.
 */
function ActiveCookingWorkspace({
  recipe,
  savedSession,
  timer,
  pantryIngredients,
  preferences,
  onSaveProgress,
  onMarkCompleted,
  onRestartSession,
  onSwitchRecipe,
}) {
  const originalServings = Number(recipe.baseServings || recipe.servings) || 2
  const steps = useMemo(
    () => (Array.isArray(recipe.steps) ? recipe.steps : []),
    [recipe.steps],
  )
  const totalSteps = steps.length

  const [currentStepIndex, setCurrentStepIndex] = useState(() => {
    const saved = savedSession?.currentStepIndex
    if (typeof saved === 'number' && saved >= 0 && saved < totalSteps) {
      return saved
    }
    return 0
  })

  const [completedSteps, setCompletedSteps] = useState(() =>
    Array.isArray(savedSession?.completedStepIndexes)
      ? savedSession.completedStepIndexes.filter((idx) => idx >= 0 && idx < totalSteps)
      : [],
  )

  const [servings, setServings] = useState(
    () => savedSession?.servings || recipe.servings || originalServings,
  )

  const [isFinished, setIsFinished] = useState(
    () => savedSession?.status === 'completed' && totalSteps > 0,
  )

  const [isRestartConfirmOpen, setIsRestartConfirmOpen] = useState(false)
  const [resumeBannerDismissed, setResumeBannerDismissed] = useState(false)
  // Snapshot on mount only so marking Step 1 complete doesn't pop up "Welcome back!"
  const [showResumeOnMount] = useState(
    () =>
      Boolean(
        savedSession &&
          savedSession.status === 'in-progress' &&
          (savedSession.completedStepIndexes?.length > 0 ||
            savedSession.currentStepIndex > 0),
      ),
  )

  const showResumeBanner = !resumeBannerDismissed && showResumeOnMount

  // Scaled ingredient list preserving original quantities
  const scaledIngredients = useMemo(() => {
    return (recipe.ingredients || []).map((item) => ({
      ...item,
      originalQuantity: Number(item.quantity) || item.quantity,
      scaledQuantity: calculateScaledQuantity(
        item.quantity,
        servings,
        originalServings,
      ),
    }))
  }, [recipe.ingredients, servings, originalServings])

  const stepDuration = useMemo(
    () => detectStepDuration(steps[currentStepIndex] || ''),
    [steps, currentStepIndex],
  )

  // Persist progress automatically whenever step, completion, or serving changes
  useEffect(() => {
    if (isFinished) return
    onSaveProgress(recipe, {
      currentStepIndex,
      completedStepIndexes: completedSteps,
      servings,
      fromLeftovers: Boolean(recipe.fromLeftovers),
      status:
        totalSteps > 0 && completedSteps.length >= totalSteps
          ? 'completed'
          : 'in-progress',
    })
  }, [recipe, currentStepIndex, completedSteps, servings, isFinished, totalSteps, onSaveProgress])

  const handleToggleComplete = useCallback(
    (stepIdx) => {
      const exists = completedSteps.includes(stepIdx)
      const next = exists
        ? completedSteps.filter((idx) => idx !== stepIdx)
        : [...completedSteps, stepIdx].sort((a, b) => a - b)

      setCompletedSteps(next)
      if (totalSteps > 0 && next.length === totalSteps) {
        setIsFinished(true)
        onMarkCompleted(recipe, {
          servings,
          fromLeftovers: Boolean(recipe.fromLeftovers),
        })
      }
    },
    [completedSteps, totalSteps, onMarkCompleted, recipe, servings],
  )

  const handlePrevStep = () => {
    setCurrentStepIndex((prev) => Math.max(0, prev - 1))
  }

  const handleNextStep = () => {
    setCurrentStepIndex((prev) => Math.min(Math.max(0, totalSteps - 1), prev + 1))
  }

  const handleFinishRecipe = () => {
    const allDone = Array.from({ length: totalSteps }, (_, idx) => idx)
    setCompletedSteps(allDone)
    setIsFinished(true)
    onMarkCompleted(recipe, {
      servings,
      fromLeftovers: Boolean(recipe.fromLeftovers),
    })
  }

  const handleConfirmRestart = () => {
    setCurrentStepIndex(0)
    setCompletedSteps([])
    setIsFinished(false)
    setResumeBannerDismissed(true)
    setIsRestartConfirmOpen(false)
    onRestartSession(recipe, { servings })
  }

  const totalTime = (Number(recipe.prepTimeMinutes) || 0) + (Number(recipe.cookTimeMinutes) || 0)

  return (
    <div className="space-y-6">
      {/* Compact navigation & resume bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/recipes">
            <Button variant="outline" size="sm">
              <ArrowLeftIcon className="h-3.5 w-3.5" />
              <span>Recipe Generator</span>
            </Button>
          </Link>
          <button
            type="button"
            onClick={onSwitchRecipe}
            className="rounded-xl px-3 py-1.5 text-xs font-semibold text-ink-muted transition-colors hover:bg-cream-dark hover:text-ink cursor-pointer"
          >
            Switch recipe
          </button>
        </div>

        <Link to="/history">
          <Button variant="ghost" size="sm">
            <HistoryIcon className="h-4 w-4 text-sage" />
            <span>Cooking History</span>
          </Button>
        </Link>
      </div>

      {/* Resume progress notice */}
      {showResumeBanner && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sage/25 bg-sage-light/70 px-4 py-3 text-xs text-sage-dark sm:text-sm">
          <p>
            Welcome back! Resuming <span className="font-semibold">{recipe.title}</span> at{' '}
            <span className="font-semibold">Step {currentStepIndex + 1}</span> (
            {completedSteps.length} of {totalSteps} completed).
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsRestartConfirmOpen(true)}
              className="font-semibold underline hover:opacity-80 cursor-pointer"
            >
              Start over
            </button>
            <button
              type="button"
              onClick={() => setResumeBannerDismissed(true)}
              className="font-semibold text-sage-dark/70 hover:text-sage-dark cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Editorial recipe overview banner */}
      <section className="overflow-hidden rounded-3xl border border-sand bg-white shadow-[var(--shadow-card)]">
        <div className="grid md:grid-cols-12">
          <div className="relative h-56 w-full md:col-span-5 md:h-auto md:min-h-[240px]">
            <RecipeImage
              src={recipe.image}
              alt={recipe.title}
              cuisine={recipe.cuisine}
            />
            {recipe.source === 'demo' && (
              <span className="absolute bottom-3 left-3 rounded-full border border-white/35 bg-ink/60 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-xs">
                Sample Recipe
              </span>
            )}
          </div>

          <div className="flex flex-col justify-between p-6 sm:p-7 md:col-span-7">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-sand bg-cream px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted">
                  {recipe.cuisine}
                </span>
                <span className="rounded-full border border-sage/20 bg-sage-light px-2.5 py-0.5 text-[11px] font-semibold text-sage-dark">
                  {recipe.dietary}
                </span>
                <span className="rounded-full border border-apricot/20 bg-apricot-light px-2.5 py-0.5 text-[11px] font-semibold text-apricot-dark">
                  {recipe.difficulty}
                </span>
              </div>

              <h1 className="mt-3 font-display text-2xl font-bold leading-tight text-ink sm:text-[2rem]">
                {recipe.title}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted sm:text-[15px]">
                {recipe.description}
              </p>
            </div>

            {/* Key stats strip */}
            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-sand/70 pt-4 text-xs sm:grid-cols-4">
              <div>
                <span className="block text-[10.5px] font-semibold uppercase tracking-wider text-ink-subtle">
                  Prep
                </span>
                <span className="mt-0.5 inline-flex items-center gap-1 font-display text-base font-bold text-ink">
                  <ClockIcon className="h-3.5 w-3.5 text-sage" />
                  {recipe.prepTimeMinutes}m
                </span>
              </div>

              <div>
                <span className="block text-[10.5px] font-semibold uppercase tracking-wider text-ink-subtle">
                  Cook
                </span>
                <span className="mt-0.5 inline-flex items-center gap-1 font-display text-base font-bold text-ink">
                  <ClockIcon className="h-3.5 w-3.5 text-apricot" />
                  {recipe.cookTimeMinutes}m
                </span>
              </div>

              <div>
                <span className="block text-[10.5px] font-semibold uppercase tracking-wider text-ink-subtle">
                  Servings
                </span>
                <span className="mt-0.5 inline-flex items-center gap-1 font-display text-base font-bold text-ink">
                  <UsersIcon className="h-3.5 w-3.5 text-sage" />
                  {servings}
                </span>
              </div>

              <div>
                <span className="block text-[10.5px] font-semibold uppercase tracking-wider text-ink-subtle">
                  Progress
                </span>
                <span className="mt-0.5 block font-display text-base font-bold text-sage-dark">
                  {completedSteps.length}/{totalSteps} steps
                </span>
              </div>
            </div>

            <p className="mt-2 text-[11px] text-ink-subtle">
              Estimated total time: {totalTime} minutes
            </p>
          </div>
        </div>
      </section>

      {/* Main distraction-free cooking grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT (Primary): Step-by-Step + Chat Assistant */}
        <div className="space-y-6 lg:col-span-7 xl:col-span-8">
          <CookingStepView
            recipe={recipe}
            steps={steps}
            currentStepIndex={currentStepIndex}
            completedSteps={completedSteps}
            scaledIngredients={scaledIngredients}
            stepDuration={stepDuration}
            isFinished={isFinished}
            onSelectStep={(idx) => setCurrentStepIndex(idx)}
            onPrevStep={handlePrevStep}
            onNextStep={handleNextStep}
            onToggleComplete={handleToggleComplete}
            onFinishRecipe={handleFinishRecipe}
            onRestart={() => setIsRestartConfirmOpen(true)}
            onLoadStepTimer={(seconds, label) => timer.setDuration(seconds, label, false)}
          />

          <CookingChatAssistant
            recipe={recipe}
            currentStepIndex={currentStepIndex}
            servings={servings}
            scaledIngredients={scaledIngredients}
            pantryIngredients={pantryIngredients}
            preferences={preferences}
          />
        </div>

        {/* RIGHT (Companion tools): Timer, Servings/Ingredients, Substitutions */}
        <div className="space-y-6 lg:col-span-5 xl:col-span-4">
          <CookingTimer
            timer={timer}
            stepDuration={stepDuration}
            stepNumber={currentStepIndex + 1}
          />

          <ServingAdjuster
            servings={servings}
            originalServings={originalServings}
            onChangeServings={setServings}
            scaledIngredients={scaledIngredients}
          />

          <IngredientSubstitutionPanel
            recipe={recipe}
            ingredients={scaledIngredients}
          />
        </div>
      </div>

      <ConfirmDialog
        isOpen={isRestartConfirmOpen}
        onClose={() => setIsRestartConfirmOpen(false)}
        onConfirm={handleConfirmRestart}
        title="Restart this recipe?"
        message={`This will reset your step progress for "${recipe.title}" back to Step 1. Your selected servings will be kept.`}
        confirmLabel="Restart Recipe"
      />
    </div>
  )
}

/**
 * Smart Cooking Assistant page rendered at "/assistant".
 * Accepts a recipe via router state ("Start Cooking" button from Recipe Generator,
 * Favourites, or History), resumes saved progress automatically, or offers a clean
 * picker when opened directly from the sidebar.
 */
function CookingAssistantPage() {
  const location = useLocation()
  const routedRecipe = location.state?.recipe || null

  const {
    inProgressSessions,
    getSession,
    upsertSession,
    markSessionCompleted,
    restartSession,
  } = useCookingProgress()
  const { favourites } = useFavourites()
  const { ingredients: pantryIngredients } = useIngredients()
  const { preferences } = useUserProfile()
  const timer = useCookingTimer()

  const [selectedRecipe, setSelectedRecipe] = useState(() => routedRecipe)
  const [showPicker, setShowPicker] = useState(false)

  const pantryDiscovery = useMemo(
    () =>
      discoverPantryRecipes({
        ingredients: pantryIngredients,
        preferences,
        source: 'demo',
      }),
    [pantryIngredients, preferences],
  )

  // If user arrives with a new recipe via router state, activate it immediately
  const activeRecipe = !showPicker
    ? selectedRecipe || routedRecipe || null
    : null

  const savedSession = activeRecipe ? getSession(activeRecipe.id) : null

  const handleSelectRecipe = (recipe) => {
    setSelectedRecipe(recipe)
    setShowPicker(false)
  }

  // Show active cooking workspace if a recipe is chosen
  if (activeRecipe) {
    return (
      <ActiveCookingWorkspace
        key={activeRecipe.id}
        recipe={activeRecipe}
        savedSession={savedSession}
        timer={timer}
        pantryIngredients={pantryIngredients}
        preferences={preferences}
        onSaveProgress={upsertSession}
        onMarkCompleted={markSessionCompleted}
        onRestartSession={restartSession}
        onSwitchRecipe={() => setShowPicker(true)}
      />
    )
  }

  // Otherwise show a pantry-aware Cooking Assistant Hub with live recommendations & chat
  const recommendedPantryRecipes = pantryDiscovery.all.slice(0, 6)

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="relative overflow-hidden rounded-3xl border border-sand bg-white p-6 shadow-[var(--shadow-card)] sm:p-8 lg:p-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-sage-light/85 blur-3xl"
        />
        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-sage/15 bg-sage-light px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-sage-dark">
              <ChefHatIcon className="h-3.5 w-3.5" />
              Smart Cooking Assistant
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-ink sm:text-[2.35rem] sm:leading-[1.12]">
              Your calm companion at the stove.
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-muted sm:text-base">
              Pick a dish below to follow step-by-step instructions with a drift-free timer,
              live serving scaler, ingredient substitutions, and cooking tips.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link to="/recipes">
              <Button variant="primary" size="md">
                <SparklesIcon className="h-4 w-4" />
                <span>Generate Recipes</span>
              </Button>
            </Link>
            <Link to="/history">
              <Button variant="outline" size="md">
                <HistoryIcon className="h-4 w-4 text-sage" />
                <span>Cooking History</span>
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Active / Resumable Cooking Sessions */}
      {inProgressSessions.length > 0 && (
        <section aria-labelledby="resume-heading" className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 id="resume-heading" className="text-xl font-bold text-ink">
              Continue Cooking
            </h2>
            <span className="text-xs font-medium text-ink-subtle">
              Saved progress in your browser
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {inProgressSessions.map((session) => {
              const completed = session.completedStepIndexes?.length || 0
              const total = session.totalSteps || session.recipe?.steps?.length || 0
              const pct = total > 0 ? Math.round((completed / total) * 100) : 0

              return (
                <article
                  key={session.recipeId}
                  className="group flex flex-col overflow-hidden rounded-3xl border border-sage/25 bg-white shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)]"
                >
                  <div className="relative h-36 w-full overflow-hidden border-b border-sand/60">
                    <RecipeImage
                      src={session.recipe?.image}
                      alt={session.recipe?.title}
                      cuisine={session.recipe?.cuisine}
                    />
                    <span className="absolute top-3 left-3 rounded-full bg-sage px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-xs">
                      {pct}% complete
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <h3 className="font-display text-lg font-bold text-ink line-clamp-1">
                      {session.recipe?.title}
                    </h3>
                    <p className="mt-1 text-xs text-ink-muted">
                      Step {Math.min((session.currentStepIndex || 0) + 1, Math.max(total, 1))} of{' '}
                      {total} · {session.servings} servings
                    </p>
                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-cream-dark">
                      <div
                        className="h-full rounded-full bg-sage"
                        style={{ width: `${Math.max(pct, 6)}%` }}
                      />
                    </div>
                    <Button
                      variant="primary"
                      size="sm"
                      fullWidth
                      onClick={() => handleSelectRecipe(session.recipe)}
                      className="mt-4"
                    >
                      <PlayIcon className="h-3.5 w-3.5" />
                      <span>Resume Cooking</span>
                    </Button>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      )}

      {/* Saved Favourites */}
      {favourites.length > 0 && (
        <section aria-labelledby="fav-cook-heading" className="space-y-4">
          <h2 id="fav-cook-heading" className="text-xl font-bold text-ink">
            From Your Favourites
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {favourites.map((recipe) => (
              <article
                key={`fav-cook-${recipe.id}`}
                className="flex flex-col overflow-hidden rounded-3xl border border-sand bg-white shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)]"
              >
                <div className="h-36 w-full overflow-hidden border-b border-sand/60">
                  <RecipeImage
                    src={recipe.image}
                    alt={recipe.title}
                    cuisine={recipe.cuisine}
                  />
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <p className="text-[11px] font-semibold text-ink-subtle">
                    {recipe.cuisine} · {recipe.dietary}
                  </p>
                  <h3 className="mt-1 font-display text-lg font-bold text-ink line-clamp-1">
                    {recipe.title}
                  </h3>
                  <Button
                    variant="secondary"
                    size="sm"
                    fullWidth
                    onClick={() => handleSelectRecipe(recipe)}
                    className="mt-4"
                  >
                    <ChefHatIcon className="h-3.5 w-3.5" />
                    <span>Start Cooking</span>
                  </Button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Pantry-Aware Cooking Assistant Chat */}
      <CookingChatAssistant
        pantryIngredients={pantryIngredients}
        preferences={preferences}
      />

      {/* Pantry-Prioritized Recipe Suggestions */}
      <section aria-labelledby="sample-cook-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="sample-cook-heading" className="text-xl font-bold text-ink">
              Recommended From Your Pantry
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Prioritizing dishes that use your {pantryIngredients.length} pantry items with minimal extra shopping.
            </p>
          </div>
          <span className="rounded-full border border-apricot/25 bg-apricot-light px-2.5 py-0.5 text-[10.5px] font-semibold text-apricot-dark">
            Pantry-Aware · Demo Data
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {recommendedPantryRecipes.map((recipe) => (
            <article
              key={`sample-cook-${recipe.id}`}
              className="flex flex-col overflow-hidden rounded-3xl border border-sand bg-white shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)]"
            >
              <div className="relative h-36 w-full overflow-hidden border-b border-sand/60">
                <RecipeImage
                  src={recipe.image}
                  alt={recipe.title}
                  cuisine={recipe.cuisine}
                />
                <span
                  className={[
                    'absolute top-2.5 left-2.5 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold',
                    recipe.missingCount === 0
                      ? 'bg-sage text-white'
                      : 'bg-apricot text-white',
                  ].join(' ')}
                >
                  {recipe.missingCount === 0
                    ? 'Ready to Cook'
                    : `${recipe.missingCount} missing`}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-ink-subtle">
                  <span>{recipe.cuisine}</span>
                  <span aria-hidden="true">·</span>
                  <span>{(recipe.prepTimeMinutes || 0) + (recipe.cookTimeMinutes || 0)} min</span>
                  <span aria-hidden="true">·</span>
                  <span>{recipe.matchPercentage}% match</span>
                </div>
                <h3 className="mt-1 font-display text-lg font-bold text-ink line-clamp-1">
                  {recipe.title}
                </h3>
                <Button
                  variant="outline"
                  size="sm"
                  fullWidth
                  onClick={() => handleSelectRecipe(recipe)}
                  className="mt-4 hover:border-sage/50 hover:text-sage-dark"
                >
                  <ChefHatIcon className="h-3.5 w-3.5" />
                  <span>Start Cooking</span>
                </Button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}

export default CookingAssistantPage
