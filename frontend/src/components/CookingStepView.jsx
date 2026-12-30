import { Link } from 'react-router-dom'
import {
  formatReadableQuantity,
  getStepCookingTip,
  getStepIngredients,
} from '../utilities/cookingAssistantHelpers'
import Button from './Button'
import {
  CheckCircleIcon,
  CheckIcon,
  ChefHatIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  LightbulbIcon,
  RotateCcwIcon,
  TimerIcon,
} from './Icons'

/**
 * Calm, distraction-free step-by-step cooking card showing ONE step at a time,
 * relevant scaled ingredients, detected duration with one-click timer trigger,
 * helpful tip, progress indicator, and completion celebration screen.
 */
function CookingStepView({
  recipe,
  steps = [],
  currentStepIndex,
  completedSteps,
  scaledIngredients = [],
  stepDuration = null,
  isFinished = false,
  onSelectStep,
  onPrevStep,
  onNextStep,
  onToggleComplete,
  onFinishRecipe,
  onRestart,
  onLoadStepTimer,
}) {
  const totalSteps = steps.length
  const completedCount = completedSteps.length
  const progressPercent =
    totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0

  if (isFinished) {
    return (
      <section className="rounded-3xl border border-sage/25 bg-white p-7 text-center shadow-[var(--shadow-card)] sm:p-10 animate-fade-up">
        <span className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-sage-light text-sage-dark shadow-xs">
          <ChefHatIcon className="h-8 w-8" />
        </span>

        <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-sage/20 bg-sage-light px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-sage-dark">
          <CheckCircleIcon className="h-3.5 w-3.5" />
          All {totalSteps} Steps Completed
        </span>

        <h2 className="mt-4 font-display text-3xl font-bold text-ink sm:text-[2.1rem]">
          Bon appétit!
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-muted sm:text-[15px]">
          You finished cooking <span className="font-semibold text-ink">{recipe.title}</span>.
          We&apos;ve saved it to your Cooking History so you can revisit it anytime.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
          <Link to="/history">
            <Button variant="primary" size="md">
              View Cooking History
            </Button>
          </Link>
          <Button variant="outline" size="md" onClick={onRestart}>
            <RotateCcwIcon className="h-4 w-4" />
            <span>Restart Recipe</span>
          </Button>
          <Link to="/recipes">
            <Button variant="ghost" size="md">
              Cook Another Recipe
            </Button>
          </Link>
        </div>
      </section>
    )
  }

  const currentStepText = steps[currentStepIndex] || ''
  const isCurrentDone = completedSteps.includes(currentStepIndex)
  const stepIngredients = getStepIngredients(currentStepText, scaledIngredients)
  const cookingTip = getStepCookingTip(currentStepText)
  const isFirstStep = currentStepIndex === 0
  const isLastStep = currentStepIndex === totalSteps - 1
  const allStepsDone = totalSteps > 0 && completedCount === totalSteps

  return (
    <section
      aria-labelledby="active-step-heading"
      className="rounded-3xl border border-sand bg-white p-6 shadow-[var(--shadow-card)] sm:p-8"
    >
      {/* Progress bar & step pills */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-sage-dark">
            Step {currentStepIndex + 1} of {totalSteps}
          </span>
          <span className="text-ink-muted">
            <span className="font-semibold text-ink">{completedCount}</span> of{' '}
            {totalSteps} completed ({progressPercent}%)
          </span>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-cream-dark">
          <div
            className="h-full rounded-full bg-sage transition-all duration-300"
            style={{ width: `${Math.max(progressPercent, isCurrentDone ? 100 : 2)}%` }}
          />
        </div>

        {/* Clickable step jump dots */}
        <div
          role="tablist"
          aria-label="Cooking steps"
          className="flex flex-wrap items-center gap-1.5 pt-1"
        >
          {steps.map((_, idx) => {
            const done = completedSteps.includes(idx)
            const active = idx === currentStepIndex
            return (
              <button
                key={`jump-step-${idx}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Go to step ${idx + 1}${done ? ' (completed)' : ''}`}
                onClick={() => onSelectStep(idx)}
                className={[
                  'inline-flex h-8 min-w-[2rem] items-center justify-center rounded-xl border px-2 text-xs font-semibold transition-all cursor-pointer',
                  active
                    ? 'border-sage bg-sage text-white shadow-xs'
                    : done
                      ? 'border-sage/30 bg-sage-light text-sage-dark'
                      : 'border-sand bg-cream/60 text-ink-muted hover:border-sand-strong hover:text-ink',
                ].join(' ')}
              >
                {done && !active ? <CheckIcon className="h-3.5 w-3.5" /> : idx + 1}
              </button>
            )
          })}
        </div>
      </div>

      {/* Main single-step reading area */}
      <div
        key={`step-body-${currentStepIndex}`}
        className="mt-7 space-y-6 border-t border-sand/70 pt-6 animate-fade-up"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className={[
                'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl font-display text-lg font-bold',
                isCurrentDone
                  ? 'bg-sage text-white'
                  : 'bg-sage-light text-sage-dark',
              ].join(' ')}
            >
              {isCurrentDone ? <CheckIcon className="h-5 w-5" /> : currentStepIndex + 1}
            </span>
            <div>
              <h2
                id="active-step-heading"
                className="font-display text-xl font-bold text-ink sm:text-2xl"
              >
                Step {currentStepIndex + 1}
              </h2>
              <p className="text-xs font-medium text-ink-subtle">
                {isCurrentDone ? 'Marked as completed' : 'Follow at your own pace'}
              </p>
            </div>
          </div>

          {stepDuration && (
            <button
              type="button"
              onClick={() =>
                onLoadStepTimer(
                  stepDuration.seconds,
                  `Step ${currentStepIndex + 1} (${stepDuration.label})`,
                )
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-apricot/30 bg-apricot-light px-3.5 py-1.5 text-xs font-semibold text-apricot-dark transition-colors hover:bg-apricot/15 cursor-pointer"
            >
              <ClockIcon className="h-3.5 w-3.5" />
              <span>{stepDuration.label}</span>
              <span aria-hidden="true">·</span>
              <TimerIcon className="h-3.5 w-3.5" />
              <span>Set Timer</span>
            </button>
          )}
        </div>

        {/* High-readability instruction */}
        <p className="text-lg leading-[1.65] font-medium text-ink sm:text-[1.32rem]">
          {currentStepText}
        </p>

        {/* Relevant ingredients for this step */}
        {stepIngredients.length > 0 && (
          <div className="rounded-2xl border border-sand/80 bg-cream/65 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
              Ingredients for this step
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {stepIngredients.map((item) => (
                <span
                  key={`step-ing-${item.name}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-sand bg-white px-3 py-1 text-xs font-semibold text-ink shadow-xs"
                >
                  <span>{item.name}</span>
                  <span className="text-sage-dark">
                    {formatReadableQuantity(item.scaledQuantity)} {item.unit}
                  </span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Helpful cooking tip */}
        <div className="flex items-start gap-3 rounded-2xl border border-sage/20 bg-sage-light/45 p-4">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-sage-dark shadow-xs">
            <LightbulbIcon className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-sage-dark">
              Cooking Tip
            </p>
            <p className="mt-0.5 text-sm leading-relaxed text-ink-muted">
              {cookingTip}
            </p>
          </div>
        </div>
      </div>

      {/* Interactive step controls */}
      <div className="mt-7 flex flex-col gap-3 border-t border-sand/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <Button
          variant={isCurrentDone ? 'outline' : 'primary'}
          size="md"
          onClick={() => onToggleComplete(currentStepIndex)}
          className={isCurrentDone ? 'border-sage/35 text-sage-dark' : ''}
        >
          <CheckCircleIcon className="h-4 w-4" />
          <span>
            {isCurrentDone ? 'Completed (Undo)' : 'Mark Step as Completed'}
          </span>
        </Button>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="md"
            onClick={onPrevStep}
            disabled={isFirstStep}
          >
            <ChevronLeftIcon className="h-4 w-4" />
            <span>Previous</span>
          </Button>

          {isLastStep ? (
            <Button
              variant="secondary"
              size="md"
              onClick={onFinishRecipe}
            >
              <CheckCircleIcon className="h-4 w-4" />
              <span>{allStepsDone ? 'Finish Dish' : 'Complete Recipe'}</span>
            </Button>
          ) : (
            <Button variant="primary" size="md" onClick={onNextStep}>
              <span>Next Step</span>
              <ChevronRightIcon className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Subtle footer control */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-subtle">
        <span>Progress saves automatically in your browser.</span>
        <button
          type="button"
          onClick={onRestart}
          className="inline-flex items-center gap-1 font-semibold text-ink-muted hover:text-danger cursor-pointer"
        >
          <RotateCcwIcon className="h-3.5 w-3.5" />
          <span>Restart Recipe</span>
        </button>
      </div>
    </section>
  )
}

export default CookingStepView
