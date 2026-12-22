import {
  formatReadableQuantity,
} from '../utilities/cookingAssistantHelpers'
import { MinusIcon, PlusIcon, RotateCcwIcon, UsersIcon } from './Icons'

/**
 * Reusable Serving Size Adjuster displaying +/- controls and the live
 * recalculated ingredient list while preserving original recipe quantities.
 */
function ServingAdjuster({
  servings,
  originalServings,
  onChangeServings,
  scaledIngredients = [],
}) {
  const isScaled = servings !== originalServings

  return (
    <section
      aria-labelledby="serving-adjuster-heading"
      className="rounded-3xl border border-sand bg-white p-5 shadow-[var(--shadow-card)] sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="serving-adjuster-heading"
          className="inline-flex items-center gap-2 text-lg font-bold text-ink"
        >
          <UsersIcon className="h-5 w-5 text-sage" />
          <span>Serving Size &amp; Ingredients</span>
        </h2>

        {isScaled && (
          <button
            type="button"
            onClick={() => onChangeServings(originalServings)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-sage hover:text-sage-dark cursor-pointer"
          >
            <RotateCcwIcon className="h-3 w-3" />
            <span>Reset ({originalServings})</span>
          </button>
        )}
      </div>

      {/* Serving stepper */}
      <div className="mt-4 flex items-center justify-between rounded-2xl border border-sand bg-cream/65 px-4 py-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
            Cooking for
          </p>
          <p className="text-xs text-ink-muted">
            Original recipe: {originalServings}{' '}
            {originalServings === 1 ? 'serving' : 'servings'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onChangeServings(Math.max(1, servings - 1))}
            disabled={servings <= 1}
            aria-label="Decrease servings"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-sand bg-white text-ink shadow-xs transition-colors hover:bg-cream-dark disabled:opacity-40 cursor-pointer"
          >
            <MinusIcon className="h-4 w-4" />
          </button>

          <span
            className="min-w-[2.2rem] text-center font-display text-2xl font-bold text-ink tabular-nums"
            aria-live="polite"
          >
            {servings}
          </span>

          <button
            type="button"
            onClick={() => onChangeServings(Math.min(16, servings + 1))}
            disabled={servings >= 16}
            aria-label="Increase servings"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-sand bg-white text-ink shadow-xs transition-colors hover:bg-cream-dark disabled:opacity-40 cursor-pointer"
          >
            <PlusIcon className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Recalculated ingredient list */}
      <ul className="mt-4 divide-y divide-sand/60">
        {scaledIngredients.map((item) => {
          const originalFormatted = formatReadableQuantity(item.originalQuantity)
          const scaledFormatted = formatReadableQuantity(item.scaledQuantity)
          return (
            <li
              key={item.name}
              className="flex items-center justify-between gap-3 py-2.5 text-sm"
            >
              <span className="font-medium text-ink">{item.name}</span>
              <div className="text-right shrink-0">
                <span className="font-semibold text-sage-dark tabular-nums">
                  {scaledFormatted} {item.unit}
                </span>
                {isScaled && (
                  <span className="block text-[10.5px] text-ink-subtle tabular-nums">
                    orig. {originalFormatted} {item.unit}
                  </span>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default ServingAdjuster
