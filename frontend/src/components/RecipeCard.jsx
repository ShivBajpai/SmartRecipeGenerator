import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from './Button'
import {
  ChefHatIcon,
  ClockIcon,
  FavouritesIcon,
  HeartFilledIcon,
  UsersIcon,
} from './Icons'
import RecipeImage from './RecipeImage'

const DIETARY_BADGE_STYLES = {
  Vegetarian: 'bg-sage-light text-sage-dark border-sage/20',
  Vegan: 'bg-sage-light text-sage-dark border-sage/25',
  Eggetarian: 'bg-amber-light text-amber border-amber/25',
  'Non-vegetarian': 'bg-apricot-light text-apricot-dark border-apricot/25',
}

const DIFFICULTY_STYLES = {
  Easy: 'text-sage-dark',
  Medium: 'text-amber',
  Hard: 'text-danger',
}

function getMatchTone(matchPercentage, missingCount) {
  if (missingCount === 0 || matchPercentage === 100) {
    return 'bg-sage text-white border-sage-dark/20'
  }
  if (missingCount <= 2 || matchPercentage >= 50) {
    return 'bg-apricot text-white border-apricot-dark/20'
  }
  return 'bg-white/95 text-ink border-sand'
}

/**
 * Redesigned YumAi editorial recipe card with photo, match bucket indicator,
 * available/missing counts, View Recipe, Save to Favourites, and Start Cooking CTA.
 */
function RecipeCard({
  recipe,
  isSaved = false,
  onViewRecipe,
  onToggleFavourite,
  showMatchInfo = true,
  index = 0,
}) {
  const navigate = useNavigate()
  const [heartPop, setHeartPop] = useState(false)

  const dietaryStyle =
    DIETARY_BADGE_STYLES[recipe.dietary] || 'bg-cream-dark text-ink-muted border-sand'
  const difficultyTone = DIFFICULTY_STYLES[recipe.difficulty] || 'text-ink-muted'
  const matchPercentage = Number.isFinite(recipe.matchPercentage)
    ? recipe.matchPercentage
    : null
  const totalIngredients = recipe.ingredients?.length || 0
  const matchedCount = recipe.availableIngredients?.length || 0
  const missingCount = recipe.missingIngredients?.length ?? Math.max(0, totalIngredients - matchedCount)

  function handleSaveClick(event) {
    event.stopPropagation()
    setHeartPop(true)
    onToggleFavourite(recipe)
    window.setTimeout(() => setHeartPop(false), 320)
  }

  function handleStartCooking() {
    navigate('/assistant', {
      state: { recipe },
    })
  }

  return (
    <article
      style={{ animationDelay: `${Math.min(index, 6) * 45}ms` }}
      className="group animate-fade-up flex h-full flex-col overflow-hidden rounded-3xl border border-sand bg-white shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-1 hover:border-sand-strong hover:shadow-[var(--shadow-card-hover)]"
    >
      {/* Photo container (favourite toggle kept as sibling to avoid nested interactive elements) */}
      <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-sand/60">
        <div
          onClick={() => onViewRecipe(recipe)}
          role="button"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              onViewRecipe(recipe)
            }
          }}
          aria-label={`Open details for ${recipe.title}`}
          className="relative h-full w-full cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-sage/30"
        >
          <RecipeImage
            src={recipe.image}
            alt={recipe.title}
            cuisine={recipe.cuisine}
            className="transition-transform duration-500 group-hover:scale-[1.04]"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/35 to-transparent"
          />

          {showMatchInfo && matchPercentage !== null && (
            <span
              className={[
                'absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold shadow-sm backdrop-blur-xs',
                getMatchTone(matchPercentage, missingCount),
              ].join(' ')}
            >
              <span>
                {missingCount === 0 ? 'Ready · 100%' : `${matchPercentage}% match`}
              </span>
            </span>
          )}

          {recipe.source === 'demo' && (
            <span className="absolute bottom-2.5 left-3 rounded-full border border-white/35 bg-black/55 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-xs">
              Sample
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleSaveClick}
          aria-label={
            isSaved
              ? `Remove ${recipe.title} from favourites`
              : `Save ${recipe.title} to favourites`
          }
          aria-pressed={isSaved}
          className={[
            'absolute top-3 right-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border shadow-sm backdrop-blur-md transition-all cursor-pointer',
            'focus:outline-none focus-visible:ring-4 focus-visible:ring-sage/30',
            isSaved
              ? 'border-apricot/40 bg-white text-apricot'
              : 'border-white/50 bg-white/90 text-ink-muted hover:bg-white hover:text-apricot',
            heartPop ? 'animate-pop' : '',
          ].join(' ')}
        >
          {isSaved ? (
            <HeartFilledIcon className="h-[18px] w-[18px]" />
          ) : (
            <FavouritesIcon className="h-[18px] w-[18px]" />
          )}
        </button>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center rounded-full border border-sand bg-cream-dark px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted">
            {recipe.cuisine}
          </span>
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${dietaryStyle}`}
          >
            {recipe.dietary}
          </span>
        </div>

        <h3 className="mt-3 font-display text-[1.2rem] font-bold leading-snug text-ink line-clamp-2 transition-colors group-hover:text-sage">
          {recipe.title}
        </h3>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-muted line-clamp-2">
          {recipe.description}
        </p>

        {/* Ingredient availability bar */}
        {showMatchInfo && totalIngredients > 0 && (
          <div className="mt-4 rounded-xl border border-sand/80 bg-cream-dark/55 px-3 py-2.5">
            <div className="flex items-center justify-between gap-2 text-[11.5px]">
              <span className="font-semibold text-ink">
                {matchedCount} available
              </span>
              <span className={missingCount === 0 ? 'font-semibold text-sage' : 'text-ink-muted'}>
                {missingCount === 0
                  ? 'Nothing missing!'
                  : `${missingCount} missing`}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-sand">
              <div
                className={[
                  'h-full rounded-full transition-all duration-500',
                  missingCount === 0
                    ? 'bg-sage'
                    : missingCount <= 2
                      ? 'bg-apricot'
                      : 'bg-ink-subtle/60',
                ].join(' ')}
                style={{ width: `${Math.max(matchPercentage || 0, 5)}%` }}
              />
            </div>
          </div>
        )}

        {/* Metadata strip */}
        <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-sand/70 pt-3.5 text-xs text-ink-muted">
          <div className="flex items-center gap-1.5">
            <ClockIcon className="h-3.5 w-3.5 shrink-0 text-sage" />
            <span>
              <span className="font-semibold text-ink">Prep:</span>{' '}
              {recipe.prepTimeMinutes}m
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <ClockIcon className="h-3.5 w-3.5 shrink-0 text-apricot" />
            <span>
              <span className="font-semibold text-ink">Cook:</span>{' '}
              {recipe.cookTimeMinutes}m
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <ChefHatIcon className="h-3.5 w-3.5 shrink-0 text-ink-subtle" />
            <span className={`font-semibold ${difficultyTone}`}>
              {recipe.difficulty}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <UsersIcon className="h-3.5 w-3.5 shrink-0 text-ink-subtle" />
            <span>
              <span className="font-semibold text-ink">
                {recipe.servings || recipe.baseServings}
              </span>{' '}
              {(recipe.servings || recipe.baseServings) === 1 ? 'serving' : 'servings'}
            </span>
          </div>
        </div>

        {/* Actions: View Recipe + Start Cooking */}
        <div className="mt-auto flex items-center gap-2 pt-4">
          <Button
            variant="primary"
            size="sm"
            onClick={() => onViewRecipe(recipe)}
            className="flex-1"
          >
            View Recipe
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleStartCooking}
            aria-label={`Start cooking ${recipe.title}`}
            className="flex-1 hover:border-sage/50 hover:text-sage-dark"
          >
            <ChefHatIcon className="h-3.5 w-3.5" />
            <span>Start Cooking</span>
          </Button>
        </div>
      </div>
    </article>
  )
}

export default RecipeCard
