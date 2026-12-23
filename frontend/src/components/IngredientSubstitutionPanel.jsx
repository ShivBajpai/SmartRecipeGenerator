import { useEffect, useState } from 'react'
import { useUserProfile } from '../hooks/useUserProfile'
import {
  getIngredientSubstitutions,
  isSubstitutionApiConfigured,
} from '../services/cookingAssistantService'
import { AlertCircleIcon, ChevronDownIcon, SwapIcon } from './Icons'

/**
 * "Missing an Ingredient?" substitution assistant panel.
 * Filters sample alternatives to match the recipe's dietary preference and
 * explains flavour/texture impact plus limitations honestly.
 */
function IngredientSubstitutionPanel({ recipe, ingredients = [] }) {
  const { preferences } = useUserProfile()
  const [selectedIngredient, setSelectedIngredient] = useState(
    () => ingredients[0]?.name || '',
  )
  const [result, setResult] = useState({ options: [], source: 'demo', note: '' })
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const apiConfigured = isSubstitutionApiConfigured()

  // Keep selected ingredient valid if the user switches recipes
  const activeIngredient = ingredients.some((item) => item.name === selectedIngredient)
    ? selectedIngredient
    : ingredients[0]?.name || ''

  useEffect(() => {
    let cancelled = false
    if (!activeIngredient) {
      return undefined
    }

    async function load() {
      setIsLoading(true)
      setError('')
      try {
        const data = await getIngredientSubstitutions({
          ingredientName: activeIngredient,
          recipeTitle: recipe?.title || '',
          dietary: recipe?.dietary || 'No preference',
          allergies: preferences.allergies || [],
        })
        if (!cancelled) setResult(data)
      } catch {
        if (!cancelled) {
          setError('Could not load substitutions right now. Please try another ingredient.')
        }
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [activeIngredient, recipe?.title, recipe?.dietary, preferences.allergies])

  return (
    <section
      aria-labelledby="substitution-heading"
      className="rounded-3xl border border-sand bg-white p-5 shadow-[var(--shadow-card)] sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2
            id="substitution-heading"
            className="inline-flex items-center gap-2 text-lg font-bold text-ink"
          >
            <SwapIcon className="h-5 w-5 text-apricot" />
            <span>Missing an Ingredient?</span>
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            Select an ingredient from this recipe to explore alternatives suited to{' '}
            <span className="font-semibold text-ink">
              {recipe?.dietary || 'your diet'}
            </span>
            .
          </p>
        </div>

        {!apiConfigured && (
          <span className="rounded-full border border-apricot/25 bg-apricot-light px-2.5 py-0.5 text-[10.5px] font-semibold text-apricot-dark">
            Sample Data
          </span>
        )}
      </div>

      {/* Ingredient selector */}
      <div className="relative mt-4">
        <label htmlFor="substitution-ingredient-select" className="sr-only">
          Choose an ingredient to substitute
        </label>
        <select
          id="substitution-ingredient-select"
          value={activeIngredient}
          onChange={(event) => setSelectedIngredient(event.target.value)}
          className="w-full appearance-none rounded-xl border border-sand bg-cream/60 py-2.5 pr-9 pl-3.5 text-sm font-medium text-ink transition-colors focus:border-sage focus:bg-white focus:outline-none focus:ring-4 focus:ring-sage/15 cursor-pointer"
        >
          {ingredients.map((item) => (
            <option key={item.name} value={item.name}>
              {item.name}
            </option>
          ))}
        </select>
        <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
      </div>

      {/* Loading / error / results */}
      <div className="mt-4 space-y-3">
        {isLoading && (
          <div className="space-y-2">
            <div className="h-20 rounded-2xl animate-shimmer" />
          </div>
        )}

        {!isLoading && error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-2xl border border-danger/25 bg-danger-light px-4 py-3 text-xs font-medium text-danger"
          >
            <AlertCircleIcon className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!isLoading && !error && result.options.length > 0 && (
          <>
            {result.options.map((option) => (
              <article
                key={option.name}
                className="rounded-2xl border border-sand/80 bg-cream/55 p-4 transition-colors hover:border-sand-strong"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-ink">
                    {option.name}
                  </h3>
                  <span className="rounded-full border border-sage/20 bg-sage-light px-2.5 py-0.5 text-[11px] font-semibold text-sage-dark">
                    {option.ratio}
                  </span>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-ink-muted sm:text-[13px]">
                  <span className="font-semibold text-ink">Taste &amp; texture:</span>{' '}
                  {option.impact}
                </p>

                <p className="mt-1.5 text-xs leading-relaxed text-amber">
                  <span className="font-semibold">Keep in mind:</span>{' '}
                  {option.limitation}
                </p>
              </article>
            ))}

            {result.note && (
              <p className="text-[11px] leading-relaxed text-ink-subtle">
                {result.note}
              </p>
            )}
          </>
        )}

        {!isLoading && !error && result.options.length === 0 && activeIngredient && (
          <div className="rounded-2xl border border-dashed border-sand-strong/70 bg-cream/40 p-4 text-xs leading-relaxed text-ink-muted">
            {result.note ||
              `No sample substitution is listed for "${activeIngredient}" yet.`}
          </div>
        )}
      </div>
    </section>
  )
}

export default IngredientSubstitutionPanel
