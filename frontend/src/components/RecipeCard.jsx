import { useState } from 'react'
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
  Vegan: 'bg-[#e6f3ec] text-[#1f5c3e] border-[#1f5c3e]/15',
  Eggetarian: 'bg-amber-light text-amber border-amber/20',
  'Non-vegetarian': 'bg-[#faeeea] text-[#9b3d2e] border-[#9b3d2e]/15',
}

const DIFFICULTY_STYLES = {
  Easy: 'text-sage-dark',
  Medium: 'text-amber',
  Hard: 'text-danger',
}

function getMatchTone(matchPercentage) {
  if (matchPercentage >= 75) {
    return 'bg-sage text-white border-sage-dark/20'
  }
  if (matchPercentage >= 45) {
    return 'bg-apricot text-white border-apricot-dark/20'
  }
  return 'bg-white/95 text-ink border-sand'
}

/**
 * Premium editorial recipe result card displaying food photography, metadata,
 * ingredient match info, View Recipe action, and Save to Favourites toggle.
 */
function RecipeCard({
  recipe,
  isSaved = false,
  onViewRecipe,
  onToggleFavourite,
  showMatchInfo = true,
  index = 0,
}) {
  const [heartPop, setHeartPop] = useState(false)

  const dietaryStyle =
    DIETARY_BADGE_STYLES[recipe.dietary] || 'bg-cream-dark text-ink-muted border-sand'
  const difficultyTone = DIFFICULTY_STYLES[recipe.difficulty] || 'text-ink-muted'
  const matchPercentage = Number.isFinite(recipe.matchPercentage)
    ? recipe.matchPercentage
    : null
  const totalIngredients = recipe.ingredients?.length || 0
  const matchedCount = recipe.availableIngredients?.length || 0

  function handleSaveClick(event) {
    event.stopPropagation()
    setHeartPop(true)
    onToggleFavourite(recipe)
    window.setTimeout(() => setHeartPop(false), 360)
  }

  return (
    <article
      style={{ animationDelay: `${Math.min(index, 8) * 55}ms` }}
      className="group animate-fade-up flex h-full flex-col overflow-hidden rounded-3xl border border-sand bg-white shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-1 hover:border-sand-strong hover:shadow-[var(--shadow-card-hover)]"
    >
      {/* Food photo banner (favourite button placed as sibling to avoid nested interactive elements) */}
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

          {/* Subtle gradient scrim for top/bottom badges */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-ink/30 to-transparent"
          />

          {/* Match badge (top-left) */}
          {showMatchInfo && matchPercentage !== null && (
            <span
              className={[
                'absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold shadow-sm backdrop-blur-xs',
                getMatchTone(matchPercentage),
              ].join(' ')}
            >
              <span>{matchPercentage}% match</span>
            </span>
          )}

          {/* Demo badge (bottom-left) */}
          {recipe.source === 'demo' && (
            <span className="absolute bottom-2.5 left-3 rounded-full border border-white/40 bg-ink/60 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-xs">
              Sample Recipe
            </span>
          )}
        </div>

        {/* Favourite toggle (top-right, sibling to avoid nested buttons) */}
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
              : 'border-white/50 bg-white/88 text-ink-muted hover:bg-white hover:text-apricot',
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

      {/* Card body */}
      <div className="flex flex-1 flex-col p-5">
        {/* Cuisine & dietary pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center rounded-full border border-sand bg-cream px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted">
            {recipe.cuisine}
          </span>
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${dietaryStyle}`}
          >
            {recipe.dietary}
          </span>
        </div>

        {/* Title + description */}
        <h3 className="mt-3 font-display text-[1.22rem] font-bold leading-snug text-ink line-clamp-2 transition-colors group-hover:text-sage-dark">
          {recipe.title}
        </h3>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-muted line-clamp-2">
          {recipe.description}
        </p>

        {/* Match progress bar */}
        {showMatchInfo && totalIngredients > 0 && (
          <div className="mt-4 rounded-xl border border-sand/70 bg-cream/60 px-3 py-2.5">
            <div className="flex items-center justify-between gap-2 text-[11.5px]">
              <span className="font-semibold text-ink">
                {matchedCount} of {totalIngredients} ingredients ready
              </span>
              <span className="text-ink-subtle">
                {recipe.missingIngredients?.length
                  ? `${recipe.missingIngredients.length} missing`
                  : 'All set!'}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-sand/70">
              <div
                className={[
                  'h-full rounded-full transition-all duration-500',
                  matchPercentage >= 75
                    ? 'bg-sage'
                    : matchPercentage >= 45
                      ? 'bg-apricot'
                      : 'bg-ink-subtle/60',
                ].join(' ')}
                style={{ width: `${Math.max(matchPercentage || 0, 4)}%` }}
              />
            </div>
          </div>
        )}

        {/* Prep / Cook / Difficulty / Servings metadata */}
        <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-sand/60 pt-3.5 text-xs text-ink-muted">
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

        {/* Actions */}
        <div className="mt-auto flex items-center gap-2 pt-4">
          <Button
            variant="primary"
            size="sm"
            fullWidth
            onClick={() => onViewRecipe(recipe)}
          >
            View Recipe
          </Button>
          <Button
            variant={isSaved ? 'secondary' : 'outline'}
            size="sm"
            onClick={handleSaveClick}
            aria-label={isSaved ? 'Saved to favourites' : 'Save to favourites'}
            className={isSaved ? 'px-3' : 'px-3 hover:border-apricot/40 hover:text-apricot'}
          >
            {isSaved ? (
              <HeartFilledIcon className="h-4 w-4" />
            ) : (
              <FavouritesIcon className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
    </article>
  )
}

export default RecipeCard
