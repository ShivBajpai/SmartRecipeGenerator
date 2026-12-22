import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../components/Button'
import {
  ChevronDownIcon,
  FavouritesIcon,
  SearchIcon,
  SparklesIcon,
} from '../components/Icons'
import RecipeCard from '../components/RecipeCard'
import RecipeDetailModal from '../components/RecipeDetailModal'
import { useFavourites } from '../hooks/useFavourites'
import { useRecentRecipes } from '../hooks/useRecentRecipes'

const SORT_OPTIONS = [
  { value: 'recent', label: 'Recently saved' },
  { value: 'name-asc', label: 'Name (A – Z)' },
  { value: 'time-asc', label: 'Shortest cook time' },
]

/**
 * Saved / Favourite Recipes page synced with localStorage via useFavourites.
 * Supports search, cuisine filtering, and sorting with zero duplicate storage.
 */
function FavouritesPage() {
  const { favourites, isFavourite, toggleFavourite } = useFavourites()
  const { recordViewedRecipe } = useRecentRecipes()
  const [selectedRecipe, setSelectedRecipe] = useState(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCuisine, setSelectedCuisine] = useState('All')
  const [sortBy, setSortBy] = useState('recent')

  const availableCuisines = useMemo(() => {
    const unique = new Set(favourites.map((item) => item.cuisine).filter(Boolean))
    return ['All', ...Array.from(unique).sort()]
  }, [favourites])

  const visibleFavourites = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    const filtered = favourites.filter((recipe) => {
      const matchesCuisine =
        selectedCuisine === 'All' || recipe.cuisine === selectedCuisine
      const matchesSearch =
        !query ||
        String(recipe.title || '').toLowerCase().includes(query) ||
        String(recipe.description || '').toLowerCase().includes(query) ||
        String(recipe.cuisine || '').toLowerCase().includes(query)
      return matchesCuisine && matchesSearch
    })

    return [...filtered].sort((a, b) => {
      if (sortBy === 'name-asc') {
        return String(a.title || '').localeCompare(String(b.title || ''))
      }
      if (sortBy === 'time-asc') {
        const timeA = (Number(a.prepTimeMinutes) || 0) + (Number(a.cookTimeMinutes) || 0)
        const timeB = (Number(b.prepTimeMinutes) || 0) + (Number(b.cookTimeMinutes) || 0)
        return timeA - timeB
      }
      // Default: recently saved
      return String(b.savedAt || '').localeCompare(String(a.savedAt || ''))
    })
  }, [favourites, searchQuery, selectedCuisine, sortBy])

  const hasFilters = searchQuery.trim() !== '' || selectedCuisine !== 'All'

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

      {/* Search, Cuisine Filter & Sort */}
      {favourites.length > 0 && (
        <section
          aria-label="Search and filter favourites"
          className="space-y-3 rounded-3xl border border-sand bg-white p-4 shadow-[var(--shadow-card)] sm:p-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative min-w-0 flex-1">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search favourite recipes..."
                aria-label="Search favourite recipes"
                className="w-full rounded-xl border border-sand bg-cream/60 py-2.5 pr-4 pl-10 text-sm text-ink placeholder:text-ink-subtle transition-colors focus:border-sage focus:bg-white focus:outline-none focus:ring-4 focus:ring-sage/15"
              />
            </div>

            <div className="relative shrink-0 sm:w-48">
              <select
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
                aria-label="Sort favourite recipes"
                className="w-full appearance-none rounded-xl border border-sand bg-cream/60 py-2.5 pr-9 pl-3.5 text-sm font-medium text-ink focus:border-sage focus:bg-white focus:outline-none focus:ring-4 focus:ring-sage/15 cursor-pointer"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
            </div>
          </div>

          {availableCuisines.length > 2 && (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-sand/60 pt-3">
              {availableCuisines.map((cuisine) => {
                const isActive = selectedCuisine === cuisine
                return (
                  <button
                    key={cuisine}
                    type="button"
                    onClick={() => setSelectedCuisine(cuisine)}
                    className={[
                      'rounded-full border px-3 py-1 text-xs font-medium transition-all cursor-pointer',
                      isActive
                        ? 'border-sage bg-sage font-semibold text-white'
                        : 'border-sand bg-cream/55 text-ink-muted hover:border-sand-strong hover:text-ink',
                    ].join(' ')}
                  >
                    {cuisine}
                  </button>
                )
              })}
            </div>
          )}
        </section>
      )}

      {/* Grid or Empty States */}
      {favourites.length === 0 ? (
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
      ) : visibleFavourites.length === 0 ? (
        <section className="rounded-3xl border border-dashed border-sand-strong/70 bg-white px-6 py-12 text-center shadow-[var(--shadow-card)]">
          <h2 className="text-lg font-bold text-ink">No matching favourites</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Try clearing your search or selecting another cuisine.
          </p>
          {hasFilters && (
            <div className="mt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setSearchQuery('')
                  setSelectedCuisine('All')
                }}
              >
                Clear Filters
              </Button>
            </div>
          )}
        </section>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
            <p>
              Showing <span className="font-semibold text-ink">{visibleFavourites.length}</span>{' '}
              of <span className="font-semibold text-ink">{favourites.length}</span> saved{' '}
              {favourites.length === 1 ? 'recipe' : 'recipes'}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('')
                  setSelectedCuisine('All')
                }}
                className="font-semibold text-sage hover:text-sage-dark cursor-pointer"
              >
                Clear filters
              </button>
            )}
          </div>

          <section
            aria-label="Saved favourite recipes"
            className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3"
          >
            {visibleFavourites.map((recipe, index) => (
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
