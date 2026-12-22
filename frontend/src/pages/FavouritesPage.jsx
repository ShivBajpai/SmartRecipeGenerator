import { useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../components/Button'
import { FavouritesIcon, SparklesIcon } from '../components/Icons'
import RecipeCard from '../components/RecipeCard'
import RecipeDetailModal from '../components/RecipeDetailModal'
import { useFavourites } from '../hooks/useFavourites'
import { useRecentRecipes } from '../hooks/useRecentRecipes'

/**
 * Saved / Favourite Recipes page synced with localStorage via useFavourites.
 */
function FavouritesPage() {
  const { favourites, isFavourite, toggleFavourite } = useFavourites()
  const { recordViewedRecipe } = useRecentRecipes()
  const [selectedRecipe, setSelectedRecipe] = useState(null)

  function handleViewRecipe(recipe) {
    setSelectedRecipe(recipe)
    recordViewedRecipe(recipe)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-[2.15rem]">
            Favourite Recipes
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-muted sm:text-[15px]">
            Your bookmarked dishes, ready whenever you want to cook them again.
          </p>
        </div>

        <Link to="/recipes" className="shrink-0">
          <Button variant="primary" size="md">
            <SparklesIcon className="h-4 w-4" />
            <span>Generate More Recipes</span>
          </Button>
        </Link>
      </section>

      {/* Grid or Empty State */}
      {favourites.length > 0 ? (
        <>
          <p className="text-xs text-ink-muted">
            <span className="font-semibold text-ink">{favourites.length}</span>{' '}
            {favourites.length === 1 ? 'saved recipe' : 'saved recipes'} stored in your
            browser.
          </p>

          <section
            aria-label="Saved favourite recipes"
            className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3"
          >
            {favourites.map((recipe, index) => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe}
                isSaved={isFavourite(recipe.id)}
                onViewRecipe={handleViewRecipe}
                onToggleFavourite={toggleFavourite}
                showMatchInfo={Number.isFinite(recipe.matchPercentage)}
                index={index}
              />
            ))}
          </section>
        </>
      ) : (
        <section className="rounded-3xl border border-dashed border-sand-strong/70 bg-white px-6 py-14 text-center shadow-[var(--shadow-card)] sm:px-10">
          <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-apricot-light text-apricot-dark">
            <FavouritesIcon className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-xl font-bold text-ink">
            No favourite recipes saved yet
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-ink-muted">
            Generate recipe ideas from your kitchen ingredients and tap the heart icon on
            any dish you&apos;d love to keep here.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <Link to="/recipes">
              <Button variant="primary">
                <SparklesIcon className="h-4 w-4" />
                <span>Explore Recipe Generator</span>
              </Button>
            </Link>
            <Link to="/ingredients">
              <Button variant="outline">Open My Ingredients</Button>
            </Link>
          </div>
        </section>
      )}

      <RecipeDetailModal
        recipe={selectedRecipe}
        isOpen={Boolean(selectedRecipe)}
        onClose={() => setSelectedRecipe(null)}
        isSaved={selectedRecipe ? isFavourite(selectedRecipe.id) : false}
        onToggleFavourite={toggleFavourite}
      />
    </div>
  )
}

export default FavouritesPage
