import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import ConfirmDialog from '../components/ConfirmDialog'
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CalendarIcon,
  CheckCircleIcon,
  ChefHatIcon,
  ChevronDownIcon,
  LeftoversIcon,
  PlusIcon,
  SearchIcon,
  SparklesIcon,
  UtensilsIcon,
} from '../components/Icons'
import LeftoverCard from '../components/LeftoverCard'
import LeftoverFormModal from '../components/LeftoverFormModal'
import RecipeCard from '../components/RecipeCard'
import RecipeDetailModal from '../components/RecipeDetailModal'
import RecipeLoadingState from '../components/RecipeLoadingState'
import { useCookingProgress } from '../hooks/useCookingProgress'
import { useFavourites } from '../hooks/useFavourites'
import { useIngredients } from '../hooks/useIngredients'
import { useLeftovers } from '../hooks/useLeftovers'
import { useRecentRecipes } from '../hooks/useRecentRecipes'
import {
  generateRecipes,
  isRecipeApiConfigured,
} from '../services/recipeService'
import {
  isLeftoversApiConfigured,
  recommendLeftoverRecipesApi,
} from '../services/leftoverService'
import {
  LEFTOVER_CATEGORIES,
  LEFTOVER_SORT_OPTIONS,
  LEFTOVER_STATUS_OPTIONS,
} from '../utilities/leftoverConstants'
import { filterAndSortLeftovers } from '../utilities/leftoverHelpers'

/**
 * Leftover Food Manager module ("Make Every Leftover Count").
 * Tracks saved leftovers in localStorage with neutral date-based statuses,
 * search/filter/sort controls, and leftover-powered recipe suggestions
 * reusing RecipeCard, RecipeDetailModal, and recipeService.
 */
function LeftoverManagerPage() {
  const navigate = useNavigate()
  const suggestionsRef = useRef(null)

  const {
    leftovers,
    isLoading,
    apiError,
    refreshLeftovers,
    addLeftover,
    updateLeftover,
    deleteLeftover,
    categoryCounts,
    statusCounts,
    storageError,
  } = useLeftovers()
  const { ingredients: pantryIngredients } = useIngredients()
  const { isFavourite, toggleFavourite } = useFavourites()
  const { recordViewedRecipe } = useRecentRecipes()
  const { leftoverCompletedCount } = useCookingProgress()

  const apiConfigured = isRecipeApiConfigured()

  // Search, filter & sort
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [selectedStatus, setSelectedStatus] = useState('All')
  const [sortBy, setSortBy] = useState('recent')

  // Modal & feedback state
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingLeftover, setEditingLeftover] = useState(null)
  const [deletingLeftover, setDeletingLeftover] = useState(null)
  const [feedback, setFeedback] = useState('')

  // Recipe suggestions state
  const [isFindingRecipes, setIsFindingRecipes] = useState(false)
  const [hasSearchedRecipes, setHasSearchedRecipes] = useState(false)
  const [suggestedRecipes, setSuggestedRecipes] = useState([])
  const [recipeError, setRecipeError] = useState('')
  const [selectedRecipe, setSelectedRecipe] = useState(null)

  useEffect(() => {
    if (!feedback) return undefined
    const timer = window.setTimeout(() => setFeedback(''), 3200)
    return () => window.clearTimeout(timer)
  }, [feedback])

  const visibleLeftovers = useMemo(
    () =>
      filterAndSortLeftovers(leftovers, {
        searchQuery,
        category: selectedCategory,
        status: selectedStatus,
        sortBy,
      }),
    [leftovers, searchQuery, selectedCategory, selectedStatus, sortBy],
  )

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'All' ||
    selectedStatus !== 'All'

  // Combined deduplicated names for recipe matching (leftovers + My Ingredients)
  const combinedIngredientNames = useMemo(() => {
    const seen = new Set()
    const merged = []
    for (const item of [...leftovers, ...pantryIngredients]) {
      const name = String(item?.name || '').trim()
      const key = name.toLowerCase()
      if (!name || seen.has(key)) continue
      seen.add(key)
      merged.push(name)
    }
    return merged
  }, [leftovers, pantryIngredients])

  function handleOpenAdd() {
    setEditingLeftover(null)
    setIsFormOpen(true)
  }

  function handleOpenEdit(item) {
    setEditingLeftover(item)
    setIsFormOpen(true)
  }

  async function handleSaveLeftover(formValues) {
    try {
      if (editingLeftover) {
        await updateLeftover(editingLeftover.id, formValues)
        setFeedback(`Updated "${formValues.name.trim()}" in your leftovers.`)
      } else {
        await addLeftover(formValues)
        setFeedback(`Added "${formValues.name.trim()}" to your leftovers.`)
      }
      setEditingLeftover(null)
    } catch {
      setFeedback('')
    }
  }

  async function handleConfirmDelete() {
    if (!deletingLeftover) return
    const removedName = deletingLeftover.name
    try {
      await deleteLeftover(deletingLeftover.id)
      setDeletingLeftover(null)
      setFeedback(`Removed "${removedName}" from your leftovers.`)
    } catch {
      setDeletingLeftover(null)
      setFeedback('')
    }
  }

  function handleClearFilters() {
    setSearchQuery('')
    setSelectedCategory('All')
    setSelectedStatus('All')
  }

  async function handleFindRecipes() {
    if (combinedIngredientNames.length === 0) {
      setRecipeError(
        'Add at least one leftover item or kitchen ingredient to see recipe ideas.',
      )
      setSuggestedRecipes([])
      setHasSearchedRecipes(true)
      return
    }

    setRecipeError('')
    setIsFindingRecipes(true)
    setHasSearchedRecipes(true)

    window.setTimeout(() => {
      suggestionsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 80)

    try {
      if (isLeftoversApiConfigured() && leftovers.length > 0) {
        const apiResult = await recommendLeftoverRecipesApi({
          cuisine: 'Any',
          diet: 'Any',
          maxTime: 30,
        })
        setSuggestedRecipes(apiResult.recipes || [])
      } else {
        const response = await generateRecipes({
          ingredients: combinedIngredientNames,
          preferences: {
            cuisine: 'Any cuisine',
            dietary: 'No preference',
            cookingTime: 'any',
            difficulty: 'Any',
            servings: 2,
          },
        })

        // Tag recipes with fromLeftovers so completing one increments the summary counter
        const enriched = (response.recipes || [])
          .slice(0, 6)
          .map((recipe) => ({ ...recipe, fromLeftovers: true }))
        setSuggestedRecipes(enriched)
      }
    } catch (error) {
      setSuggestedRecipes([])
      setRecipeError(
        error?.userMessage ||
          error?.message ||
          'Could not load recipe suggestions right now. Please try again.',
      )
    } finally {
      setIsFindingRecipes(false)
    }
  }

  function handleOpenInGenerator() {
    navigate('/recipes', {
      state: {
        preselectedIngredients: combinedIngredientNames,
      },
    })
  }

  function handleViewRecipe(recipe) {
    setSelectedRecipe(recipe)
    recordViewedRecipe(recipe)
  }

  function handleToggleFavourite(recipe) {
    const added = toggleFavourite(recipe)
    setFeedback(
      added
        ? `Saved "${recipe.title}" to Favourites.`
        : `Removed "${recipe.title}" from Favourites.`,
    )
  }

  return (
    <div className="space-y-8">
      {/* Editorial Hero Header */}
      <section className="relative overflow-hidden rounded-3xl border border-sand bg-white p-6 shadow-[var(--shadow-card)] sm:p-8 lg:p-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-apricot-light/85 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-32 h-56 w-56 rounded-full bg-sage-light/80 blur-3xl"
        />

        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-apricot/20 bg-apricot-light px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-apricot-dark">
              <LeftoversIcon className="h-3.5 w-3.5" />
              Leftover Food Manager
            </span>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-ink sm:text-[2.35rem] sm:leading-[1.12]">
              Make Every Leftover Count
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-muted sm:text-base">
              Give your leftovers a second life with delicious recipe ideas. Track what&apos;s
              stored, notice upcoming dates, and cut down food waste effortlessly.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <Button variant="outline" size="md" onClick={handleFindRecipes}>
              <SparklesIcon className="h-4 w-4 text-apricot" />
              <span>Find Recipes</span>
            </Button>
            <Button variant="primary" size="md" onClick={handleOpenAdd}>
              <PlusIcon className="h-4 w-4" />
              <span>Add Leftover</span>
            </Button>
          </div>
        </div>
      </section>

      {/* Feedback / Storage alerts */}
      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2.5 rounded-2xl border border-sage/25 bg-sage-light px-4 py-3 text-sm font-medium text-sage-dark"
        >
          <CheckCircleIcon className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {storageError && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-2xl border border-amber/25 bg-amber-light px-4 py-3 text-sm font-medium text-amber"
        >
          <AlertCircleIcon className="h-4 w-4 shrink-0" />
          <span>{storageError}</span>
        </div>
      )}

      {apiError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-danger/25 bg-danger-light px-4 py-3 text-sm font-medium text-danger"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircleIcon className="h-4 w-4 shrink-0" />
            <span>{apiError}</span>
          </span>
          <button
            type="button"
            onClick={refreshLeftovers}
            className="text-xs font-semibold underline hover:opacity-80 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {isLoading && (
        <p role="status" className="text-xs font-medium text-ink-muted">
          Syncing leftovers with backend...
        </p>
      )}

      {/* Summary KPI cards */}
      <section
        aria-label="Leftover inventory summary"
        className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-sand bg-white px-5 py-4 shadow-[var(--shadow-card)]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
              Total Leftover Items
            </p>
            <p className="mt-1 font-display text-3xl font-bold text-ink">
              {leftovers.length}
            </p>
          </div>
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sage-light text-sage-dark">
            <LeftoversIcon className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-sand bg-white px-5 py-4 shadow-[var(--shadow-card)]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
              Marked &ldquo;Use Soon&rdquo;
            </p>
            <p className="mt-1 font-display text-3xl font-bold text-ink">
              {statusCounts.soon}
            </p>
          </div>
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-light text-amber">
            <CalendarIcon className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-sand bg-white px-5 py-4 shadow-[var(--shadow-card)]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
              Past Entered Date
            </p>
            <p className="mt-1 font-display text-3xl font-bold text-ink">
              {statusCounts.passed}
            </p>
          </div>
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-danger-light text-danger">
            <AlertCircleIcon className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-sand bg-white px-5 py-4 shadow-[var(--shadow-card)]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
              Recipes Made
            </p>
            <p className="mt-1 font-display text-3xl font-bold text-ink">
              {leftoverCompletedCount}
            </p>
          </div>
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-apricot-light text-apricot-dark">
            <ChefHatIcon className="h-5 w-5" />
          </span>
        </div>
      </section>

      {/* Honest food-condition disclaimer */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-sand bg-white/85 px-4 py-3 text-xs leading-relaxed text-ink-muted">
        <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber" />
        <p>
          <span className="font-semibold text-ink">Tracking reminder:</span> Status
          labels (<span className="font-medium">Freshly Added</span>,{' '}
          <span className="font-medium">Use Soon</span>,{' '}
          <span className="font-medium">Date Passed</span>) are calculated strictly from
          the dates you enter and do not guarantee food safety. Always check storage
          conditions and the food&apos;s appearance, smell, and texture before using it.
        </p>
      </div>

      {/* Search, Filters & Sort Controls */}
      <section
        aria-label="Search, filter and sort leftovers"
        className="space-y-4 rounded-3xl border border-sand bg-white p-4 shadow-[var(--shadow-card)] sm:p-5"
      >
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          {/* Search */}
          <div className="relative min-w-0 flex-1">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search leftovers by name or notes..."
              aria-label="Search leftovers by name"
              className="w-full rounded-xl border border-sand bg-cream/60 py-2.5 pr-4 pl-10 text-sm text-ink placeholder:text-ink-subtle transition-colors focus:border-sage focus:bg-white focus:outline-none focus:ring-4 focus:ring-sage/15"
            />
          </div>

          {/* Status dropdown */}
          <div className="relative shrink-0 md:w-48">
            <select
              value={selectedStatus}
              onChange={(event) => setSelectedStatus(event.target.value)}
              aria-label="Filter leftovers by status"
              className="w-full appearance-none rounded-xl border border-sand bg-cream/60 py-2.5 pr-9 pl-3.5 text-sm font-medium text-ink transition-colors focus:border-sage focus:bg-white focus:outline-none focus:ring-4 focus:ring-sage/15 cursor-pointer"
            >
              {LEFTOVER_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
          </div>

          {/* Sort dropdown */}
          <div className="relative shrink-0 md:w-52">
            <select
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
              aria-label="Sort leftovers"
              className="w-full appearance-none rounded-xl border border-sand bg-cream/60 py-2.5 pr-9 pl-3.5 text-sm font-medium text-ink transition-colors focus:border-sage focus:bg-white focus:outline-none focus:ring-4 focus:ring-sage/15 cursor-pointer"
            >
              {LEFTOVER_SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
          </div>
        </div>

        {/* Category chips */}
        <div className="flex flex-wrap items-center gap-2 border-t border-sand/60 pt-4">
          <button
            type="button"
            onClick={() => setSelectedCategory('All')}
            className={[
              'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer',
              selectedCategory === 'All'
                ? 'border-sage bg-sage text-white shadow-xs'
                : 'border-sand bg-cream/50 text-ink-muted hover:border-sand-strong hover:text-ink',
            ].join(' ')}
          >
            <span>All</span>
            <span
              className={[
                'rounded-full px-1.5 py-0.5 text-[10px] leading-none',
                selectedCategory === 'All'
                  ? 'bg-white/20 text-white'
                  : 'bg-white text-ink-muted',
              ].join(' ')}
            >
              {leftovers.length}
            </span>
          </button>

          {LEFTOVER_CATEGORIES.map((category) => {
            const count = categoryCounts[category.id] || 0
            const isActive = selectedCategory === category.id
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => setSelectedCategory(category.id)}
                className={[
                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all cursor-pointer',
                  isActive
                    ? 'border-sage bg-sage font-semibold text-white shadow-xs'
                    : 'border-sand bg-white text-ink-muted hover:border-sand-strong hover:bg-cream/60 hover:text-ink',
                ].join(' ')}
              >
                <span
                  className={[
                    'h-1.5 w-1.5 rounded-full',
                    isActive ? 'bg-white/85' : category.dotClass,
                  ].join(' ')}
                />
                <span>{category.label}</span>
                <span
                  className={[
                    'rounded-full px-1.5 py-0.5 text-[10px] leading-none',
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-cream-dark text-ink-subtle',
                  ].join(' ')}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {/* Results count */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
        <p>
          Showing <span className="font-semibold text-ink">{visibleLeftovers.length}</span>{' '}
          of <span className="font-semibold text-ink">{leftovers.length}</span>{' '}
          {leftovers.length === 1 ? 'leftover item' : 'leftover items'}
        </p>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleClearFilters}
            className="font-semibold text-sage hover:text-sage-dark cursor-pointer"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Leftovers Grid */}
      {visibleLeftovers.length > 0 ? (
        <section
          aria-label="Saved leftover items"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {visibleLeftovers.map((item) => (
            <LeftoverCard
              key={item.id}
              leftover={item}
              onEdit={handleOpenEdit}
              onDelete={setDeletingLeftover}
            />
          ))}
        </section>
      ) : (
        <section className="rounded-3xl border border-dashed border-sand-strong/70 bg-white px-6 py-12 text-center shadow-[var(--shadow-card)] sm:px-10">
          <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-apricot-light text-apricot-dark">
            {hasActiveFilters ? (
              <SearchIcon className="h-6 w-6" />
            ) : (
              <LeftoversIcon className="h-6 w-6" />
            )}
          </span>
          <h2 className="mt-4 text-xl font-bold text-ink">
            {hasActiveFilters
              ? 'No matching leftovers found'
              : 'No leftovers saved right now'}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted">
            {hasActiveFilters
              ? 'Try changing your search query, category, or status filter.'
              : 'Add extra cooked rice, vegetables, bread, or sauces here so you can turn them into your next meal.'}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            {hasActiveFilters && (
              <Button variant="outline" onClick={handleClearFilters}>
                Clear Filters
              </Button>
            )}
            <Button variant="primary" onClick={handleOpenAdd}>
              <PlusIcon className="h-4 w-4" />
              <span>Add Leftover</span>
            </Button>
          </div>
        </section>
      )}

      {/* Prominent Recipe Suggestions Section */}
      <section
        ref={suggestionsRef}
        aria-labelledby="leftover-recipes-heading"
        className="scroll-mt-24 space-y-5 rounded-3xl border border-sand bg-white p-6 shadow-[var(--shadow-card)] sm:p-8"
      >
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sage/20 bg-sage-light px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-sage-dark">
                <UtensilsIcon className="h-3.5 w-3.5" />
                Second-Life Ideas
              </span>
              {!apiConfigured && (
                <span className="inline-flex items-center gap-1 rounded-full border border-apricot/25 bg-apricot-light px-2.5 py-0.5 text-[10.5px] font-semibold text-apricot-dark">
                  <SparklesIcon className="h-3 w-3" />
                  Demo Mode · Sample Recipes
                </span>
              )}
            </div>

            <h2
              id="leftover-recipes-heading"
              className="mt-3 text-2xl font-bold text-ink sm:text-[1.85rem]"
            >
              Recipes You Can Make With Your Leftovers
            </h2>
            <p className="mt-1.5 text-sm text-ink-muted">
              Matches{' '}
              <span className="font-semibold text-ink">
                {leftovers.length} {leftovers.length === 1 ? 'leftover' : 'leftovers'}
              </span>{' '}
              together with{' '}
              <span className="font-semibold text-ink">
                {pantryIngredients.length} pantry{' '}
                {pantryIngredients.length === 1 ? 'ingredient' : 'ingredients'}
              </span>{' '}
              from My Ingredients.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <Button
              variant="primary"
              size="md"
              isLoading={isFindingRecipes}
              onClick={handleFindRecipes}
            >
              {!isFindingRecipes && <SparklesIcon className="h-4 w-4" />}
              <span>{isFindingRecipes ? 'Finding Recipes...' : 'Find Recipes'}</span>
            </Button>

            <Button variant="outline" size="md" onClick={handleOpenInGenerator}>
              <span>Open in Recipe Generator</span>
              <ArrowRightIcon className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Loading / error / recipe cards */}
        {isFindingRecipes && <RecipeLoadingState />}

        {!isFindingRecipes && recipeError && (
          <div
            role="alert"
            className="flex items-center gap-2.5 rounded-2xl border border-danger/25 bg-danger-light px-4 py-3 text-sm font-medium text-danger"
          >
            <AlertCircleIcon className="h-4 w-4 shrink-0" />
            <span>{recipeError}</span>
          </div>
        )}

        {!isFindingRecipes && !recipeError && hasSearchedRecipes && suggestedRecipes.length > 0 && (
          <div className="space-y-4">
            <p className="text-xs text-ink-muted">
              Showing top <span className="font-semibold text-ink">{suggestedRecipes.length}</span>{' '}
              sample matches ranked by available leftovers &amp; pantry items.
            </p>
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {suggestedRecipes.map((recipe, index) => (
                <RecipeCard
                  key={recipe.id}
                  recipe={recipe}
                  isSaved={isFavourite(recipe.id)}
                  onViewRecipe={handleViewRecipe}
                  onToggleFavourite={handleToggleFavourite}
                  showMatchInfo
                  index={index}
                />
              ))}
            </div>
          </div>
        )}

        {!isFindingRecipes && !recipeError && !hasSearchedRecipes && (
          <div className="rounded-2xl border border-dashed border-sand-strong/70 bg-cream/45 px-6 py-8 text-center">
            <p className="text-sm text-ink-muted">
              Click <span className="font-semibold text-ink">Find Recipes</span> to see
              sample dishes matching your leftovers and My Ingredients, showing what you
              already have and what&apos;s missing.
            </p>
          </div>
        )}

        <p className="text-[11px] text-ink-subtle">
          {apiConfigured
            ? 'Connected to backend recipe recommendation API.'
            : 'Suggestions above use curated sample recipes (not AI-generated) until the Flask recipe endpoint is connected.'}
        </p>
      </section>

      {/* Modals */}
      <LeftoverFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false)
          setEditingLeftover(null)
        }}
        onSave={handleSaveLeftover}
        initialLeftover={editingLeftover}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingLeftover)}
        onClose={() => setDeletingLeftover(null)}
        onConfirm={handleConfirmDelete}
        title="Delete leftover item?"
        message={
          deletingLeftover
            ? `Are you sure you want to remove "${deletingLeftover.name}" from your leftover list? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete Leftover"
      />

      <RecipeDetailModal
        recipe={selectedRecipe}
        isOpen={Boolean(selectedRecipe)}
        onClose={() => setSelectedRecipe(null)}
        isSaved={selectedRecipe ? isFavourite(selectedRecipe.id) : false}
        onToggleFavourite={handleToggleFavourite}
      />
    </div>
  )
}

export default LeftoverManagerPage
