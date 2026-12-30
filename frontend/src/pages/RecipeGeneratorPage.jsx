import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Button from '../components/Button'
import Dropdown from '../components/Dropdown'
import {
  AlertCircleIcon,
  CalendarIcon,
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  CloseIcon,
  FavouritesIcon,
  IngredientsIcon,
  MinusIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  ShieldAlertIcon,
  SlidersIcon,
  SparklesIcon,
  UtensilsIcon,
} from '../components/Icons'
import RecipeCard from '../components/RecipeCard'
import RecipeDetailModal from '../components/RecipeDetailModal'
import RecipeLoadingState from '../components/RecipeLoadingState'
import { useFavourites } from '../hooks/useFavourites'
import { useIngredients } from '../hooks/useIngredients'
import { useRecentRecipes } from '../hooks/useRecentRecipes'
import { useUserProfile } from '../hooks/useUserProfile'
import {
  generateRecipes,
  isRecipeApiConfigured,
} from '../services/recipeService'
import {
  getCategoryMeta,
  getExpiryInfo,
} from '../utilities/ingredientHelpers'
import {
  COOKING_TIME_OPTIONS,
  CUISINE_OPTIONS,
  DEFAULT_RECIPE_PREFERENCES,
  DIETARY_OPTIONS,
  DIFFICULTY_OPTIONS,
} from '../utilities/sampleRecipesData'

const PAGE_SIZE = 6

/**
 * YumAi Pantry-Aware AI Recipe Generator ("What shall we cook today?").
 *
 * Key upgrades:
 * - Scenario A: If NO ingredients are manually selected, automatically uses
 *   the user's COMPLETE pantry from My Ingredients—zero error when pantry has items!
 * - Scenario B: If SOME ingredients are selected, discovers distinct recipes using
 *   valid 2-, 3-, 4+, and full-subset combinations (alias-aware).
 * - Results are categorized & ranked into:
 *     1. Ready to Cook (0 missing)
 *     2. Almost There  (1–2 missing)
 *     3. Explore More  (3+ missing)
 * - Uses YumAi custom accessible Dropdown components throughout.
 */
function RecipeGeneratorPage() {
  const location = useLocation()
  const preselectedFromState = Array.isArray(location.state?.preselectedIngredients)
    ? location.state.preselectedIngredients
    : null

  const { ingredients: pantryIngredients, addIngredient } = useIngredients()
  const { isFavourite, toggleFavourite } = useFavourites()
  const { recordViewedRecipe } = useRecentRecipes()
  const { preferences: savedPreferences } = useUserProfile()

  const resultsRef = useRef(null)

  const [customIngredients, setCustomIngredients] = useState(() => {
    if (!preselectedFromState) return []
    const pantryKeys = new Set(
      pantryIngredients.map((item) => item.name.trim().toLowerCase()),
    )
    const seen = new Set()
    const extras = []
    for (const raw of preselectedFromState) {
      const trimmed = String(raw || '').trim()
      const key = trimmed.toLowerCase()
      if (!trimmed || pantryKeys.has(key) || seen.has(key)) continue
      seen.add(key)
      extras.push({
        id: `leftover_handoff_${key.replace(/\s+/g, '_')}`,
        name: trimmed,
        category: 'Others',
        quantity: 1,
        unit: 'pieces',
        expiryDate: '',
      })
    }
    return extras
  })
  const [manualInput, setManualInput] = useState('')
  const [saveToPantry, setSaveToPantry] = useState(true)
  const [manualError, setManualError] = useState('')

  const [ingredientSearch, setIngredientSearch] = useState('')
  // Start empty by default OR with preselected Leftover items — Scenario A auto-uses pantry!
  const [selectedNames, setSelectedNames] = useState(() => {
    if (preselectedFromState && preselectedFromState.length > 0) {
      const seen = new Set()
      return preselectedFromState.filter((raw) => {
        const key = String(raw || '').trim().toLowerCase()
        if (!key || seen.has(key)) return false
        seen.add(key)
        return true
      })
    }
    return []
  })

  const [preferences, setPreferences] = useState(() => ({
    cuisine: CUISINE_OPTIONS.includes(savedPreferences.cuisine)
      ? savedPreferences.cuisine
      : DEFAULT_RECIPE_PREFERENCES.cuisine,
    dietary: DIETARY_OPTIONS.includes(savedPreferences.dietary)
      ? savedPreferences.dietary
      : DEFAULT_RECIPE_PREFERENCES.dietary,
    cookingTime: savedPreferences.cookingTime || DEFAULT_RECIPE_PREFERENCES.cookingTime,
    difficulty: DEFAULT_RECIPE_PREFERENCES.difficulty,
    servings:
      Number(savedPreferences.servings) >= 1 && Number(savedPreferences.servings) <= 12
        ? Number(savedPreferences.servings)
        : DEFAULT_RECIPE_PREFERENCES.servings,
  }))

  const [isGenerating, setIsGenerating] = useState(false)
  const [hasGenerated, setHasGenerated] = useState(false)
  const [generatedRecipes, setGeneratedRecipes] = useState([])
  const [generationMeta, setGenerationMeta] = useState(null)
  const [lastUsedSource, setLastUsedSource] = useState('pantry') // 'pantry' | 'selected'
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE)
  const [activeBucketFilter, setActiveBucketFilter] = useState('all')
  const [validationError, setValidationError] = useState('')
  const [generationError, setGenerationError] = useState('')
  const [selectedRecipe, setSelectedRecipe] = useState(null)
  const [toastMessage, setToastMessage] = useState('')

  const apiConfigured = isRecipeApiConfigured()

  useEffect(() => {
    if (!toastMessage) return undefined
    const timer = window.setTimeout(() => setToastMessage(''), 2800)
    return () => window.clearTimeout(timer)
  }, [toastMessage])

  const availableIngredients = useMemo(() => {
    const seen = new Set()
    const merged = []
    for (const item of pantryIngredients) {
      const key = item.name.trim().toLowerCase()
      if (!seen.has(key)) {
        seen.add(key)
        merged.push({ ...item, isCustom: false })
      }
    }
    for (const custom of customIngredients) {
      const key = custom.name.trim().toLowerCase()
      if (!seen.has(key)) {
        seen.add(key)
        merged.push({ ...custom, isCustom: true })
      }
    }
    return merged
  }, [pantryIngredients, customIngredients])

  const selectedSet = useMemo(
    () => new Set(selectedNames.map((name) => name.trim().toLowerCase())),
    [selectedNames],
  )

  const visibleIngredients = useMemo(() => {
    const query = ingredientSearch.trim().toLowerCase()
    if (!query) return availableIngredients
    return availableIngredients.filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        String(item.category || '').toLowerCase().includes(query),
    )
  }, [availableIngredients, ingredientSearch])

  function toggleIngredient(name) {
    const key = name.trim().toLowerCase()
    setValidationError('')
    setSelectedNames((prev) => {
      const exists = prev.some((item) => item.trim().toLowerCase() === key)
      if (exists) return prev.filter((item) => item.trim().toLowerCase() !== key)
      return [...prev, name.trim()]
    })
  }

  function handleSelectAll() {
    setValidationError('')
    setSelectedNames(availableIngredients.map((item) => item.name))
  }

  function handleClearSelection() {
    setSelectedNames([])
  }

  async function handleAddManualIngredient(event) {
    event.preventDefault()
    const trimmed = manualInput.trim()

    if (!trimmed) {
      setManualError('Enter an ingredient name to add.')
      return
    }
    if (trimmed.length < 2) {
      setManualError('Please enter at least 2 characters.')
      return
    }

    const key = trimmed.toLowerCase()
    const alreadyExists = availableIngredients.some(
      (item) => item.name.trim().toLowerCase() === key,
    )

    let savedToPantryOk = false
    if (!alreadyExists) {
      if (saveToPantry) {
        try {
          await addIngredient({
            name: trimmed,
            category: 'Others',
            quantity: 1,
            unit: 'pieces',
            expiryDate: '',
          })
          savedToPantryOk = true
        } catch {
          setManualError(
            'Could not save to My Ingredients on the backend. Uncheck "Also save" to use temporarily.',
          )
          return
        }
      } else {
        setCustomIngredients((prev) => [
          {
            id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            name: trimmed,
            category: 'Others',
            quantity: 1,
            unit: 'pieces',
            expiryDate: '',
          },
          ...prev,
        ])
      }
    }

    if (!selectedSet.has(key)) {
      setSelectedNames((prev) => [...prev, trimmed])
    }

    setManualInput('')
    setManualError('')
    setValidationError('')
    setToastMessage(
      alreadyExists
        ? `"${trimmed}" is already available and selected.`
        : savedToPantryOk
          ? `Added "${trimmed}" to My Ingredients and selected it.`
          : `Added "${trimmed}" for this recipe search.`,
    )
  }

  function updatePreference(field, value) {
    setPreferences((prev) => ({ ...prev, [field]: value }))
  }

  async function handleGenerate(options = { shuffle: false }) {
    // Scenario A: No manual selection -> automatically use complete pantry!
    const usingFullPantry = selectedNames.length === 0
    const activePool = usingFullPantry
      ? availableIngredients.map((item) => item.name)
      : selectedNames

    if (activePool.length === 0) {
      setValidationError(
        'Your pantry is empty. Add ingredients in My Ingredients (or type one above) to discover recipes.',
      )
      setGenerationError('')
      return
    }

    setValidationError('')
    setGenerationError('')
    setIsGenerating(true)
    setHasGenerated(true)
    setLastUsedSource(usingFullPantry ? 'pantry' : 'selected')
    setVisibleLimit(PAGE_SIZE)
    setActiveBucketFilter('all')

    window.setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 80)

    try {
      const response = await generateRecipes({
        ingredients: activePool,
        preferences: {
          ...preferences,
          avoidIngredients: savedPreferences.avoidIngredients || [],
        },
        shuffle: Boolean(options.shuffle),
      })

      const seenIds = new Set()
      const uniqueRecipes = (response.recipes || []).filter((recipe) => {
        if (!recipe?.id || seenIds.has(recipe.id)) return false
        seenIds.add(recipe.id)
        return true
      })

      setGeneratedRecipes(uniqueRecipes)
      setGenerationMeta({
        source: response.source || 'demo',
        broadened: Boolean(response.meta?.broadened),
        readyCount: response.meta?.readyCount ?? 0,
        almostCount: response.meta?.almostCount ?? 0,
        exploreCount: response.meta?.exploreCount ?? 0,
        ingredientCount: activePool.length,
      })
    } catch (error) {
      setGeneratedRecipes([])
      setGenerationMeta(null)
      setGenerationError(
        error?.userMessage ||
          error?.message ||
          'We could not generate recipes right now. Please try again.',
      )
    } finally {
      setIsGenerating(false)
    }
  }

  function handleResetFilters() {
    setPreferences(DEFAULT_RECIPE_PREFERENCES)
  }

  function handleViewRecipe(recipe) {
    setSelectedRecipe(recipe)
    recordViewedRecipe(recipe)
  }

  function handleToggleFavourite(recipe) {
    const added = toggleFavourite(recipe)
    setToastMessage(
      added
        ? `Saved "${recipe.title}" to Favourites.`
        : `Removed "${recipe.title}" from Favourites.`,
    )
  }

  // Categorized recipe buckets
  const buckets = useMemo(() => {
    const ready = generatedRecipes.filter((r) => r.matchBucket === 'ready')
    const almost = generatedRecipes.filter((r) => r.matchBucket === 'almost')
    const explore = generatedRecipes.filter((r) => r.matchBucket === 'explore')
    return { ready, almost, explore }
  }, [generatedRecipes])

  const filteredRecipes = useMemo(() => {
    if (activeBucketFilter === 'ready') return buckets.ready
    if (activeBucketFilter === 'almost') return buckets.almost
    if (activeBucketFilter === 'explore') return buckets.explore
    return generatedRecipes
  }, [activeBucketFilter, buckets, generatedRecipes])

  const paginatedRecipes = filteredRecipes.slice(0, visibleLimit)
  const hasMore = filteredRecipes.length > visibleLimit

  function renderBucketGrid(title, subtitle, icon, list, badgeClass) {
    if (list.length === 0) return null
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-lg font-bold text-ink sm:text-xl">
              {icon}
              <span>{title}</span>
              <span className={`rounded-full border px-2.5 py-0.5 font-sans text-xs font-semibold ${badgeClass}`}>
                {list.length}
              </span>
            </h3>
            <p className="mt-0.5 text-xs text-ink-muted">{subtitle}</p>
          </div>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((recipe, index) => (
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
    )
  }

  return (
    <div className="space-y-7">
      {/* YumAi Editorial Header */}
      <section className="rounded-3xl border border-sand bg-white p-6 shadow-[var(--shadow-card)] sm:p-8">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-sage/20 bg-sage-light px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-sage-dark">
                <span className="h-1.5 w-1.5 rounded-full bg-sage" />
                YumAi Recipe Engine
              </span>
              {!apiConfigured && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-apricot/25 bg-apricot-light px-3 py-1 text-[11px] font-semibold text-apricot-dark">
                  <SparklesIcon className="h-3 w-3" />
                  Demo Mode · Smart Subset Matching
                </span>
              )}
            </div>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-ink sm:text-[2.35rem] sm:leading-[1.12]">
              What shall we cook today?
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted sm:text-base">
              Click <span className="font-semibold text-ink">Generate Recipes</span> anytime to
              automatically search your full pantry, or pick a few items to explore
              smart subset combinations.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link to="/ingredients">
              <Button variant="outline" size="sm">
                <IngredientsIcon className="h-4 w-4 text-sage" />
                <span>My Ingredients ({pantryIngredients.length})</span>
              </Button>
            </Link>
            <Link to="/favourites">
              <Button variant="outline" size="sm">
                <FavouritesIcon className="h-4 w-4 text-apricot" />
                <span>View Favourites</span>
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Allergy reminder */}
      {savedPreferences.allergies?.length > 0 && (
        <div
          role="note"
          className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-danger/25 bg-danger-light px-4 py-3 text-xs text-ink"
        >
          <div className="flex items-start gap-2.5">
            <ShieldAlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
            <p className="leading-relaxed">
              <span className="font-bold text-danger">Allergy reminder:</span> Listed:{' '}
              <span className="font-semibold">{savedPreferences.allergies.join(', ')}</span>.
              Always inspect every ingredient label before cooking.
            </p>
          </div>
          <Link to="/settings" className="shrink-0 font-semibold text-danger underline">
            Edit allergies
          </Link>
        </div>
      )}

      {/* Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-5 z-40 flex items-center gap-2 rounded-2xl border border-sage/25 bg-ink px-4 py-3 text-xs font-medium text-cream shadow-lg sm:right-6 sm:text-sm animate-fade-up"
        >
          <SparklesIcon className="h-4 w-4 shrink-0 text-peach" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Generator Studio Grid */}
      <section className="grid gap-6 lg:grid-cols-12">
        {/* LEFT: Ingredients Pool */}
        <div className="flex flex-col space-y-5 rounded-3xl border border-sand bg-white p-5 shadow-[var(--shadow-card)] sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-ink">
                1. Pantry &amp; Ingredient Focus
              </h2>
              <p className="mt-1 text-xs text-ink-muted sm:text-sm">
                Leave unselected to search your entire pantry ({availableIngredients.length}{' '}
                items), or select items to explore subset combinations.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={handleSelectAll}
                disabled={availableIngredients.length === 0}
                className="font-semibold text-sage hover:text-sage-dark disabled:opacity-40 cursor-pointer"
              >
                Select all
              </button>
              <span aria-hidden="true" className="text-sand-strong">·</span>
              <button
                type="button"
                onClick={handleClearSelection}
                disabled={selectedNames.length === 0}
                className="font-semibold text-ink-muted hover:text-ink disabled:opacity-40 cursor-pointer"
              >
                Use full pantry
              </button>
            </div>
          </div>

          <div className="relative">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
            <input
              type="search"
              value={ingredientSearch}
              onChange={(event) => setIngredientSearch(event.target.value)}
              placeholder="Search your pantry..."
              aria-label="Search available ingredients"
              className="w-full rounded-xl border border-sand bg-cream-dark/50 py-2.5 pr-4 pl-10 text-sm text-ink placeholder:text-ink-subtle focus:border-sage focus:bg-white focus:outline-none focus:ring-4 focus:ring-sage/15"
            />
          </div>

          {availableIngredients.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-sand-strong bg-cream-dark/40 px-5 py-8 text-center">
              <p className="text-sm font-medium text-ink">Your pantry is empty</p>
              <p className="mt-1 text-xs text-ink-muted">
                Add items below or head to{' '}
                <Link to="/ingredients" className="font-semibold text-sage underline">
                  My Ingredients
                </Link>
                .
              </p>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {visibleIngredients.map((item) => {
                const isSelected = selectedSet.has(item.name.trim().toLowerCase())
                const categoryMeta = getCategoryMeta(item.category)
                const expiryInfo = getExpiryInfo(item.expiryDate)
                const isSoon =
                  expiryInfo.status === 'soon' ||
                  expiryInfo.status === 'today' ||
                  expiryInfo.status === 'past'

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleIngredient(item.name)}
                    aria-pressed={isSelected}
                    className={[
                      'inline-flex items-center gap-2 rounded-2xl border px-3.5 py-2 text-sm font-medium transition-all cursor-pointer',
                      isSelected
                        ? 'border-sage bg-sage text-white shadow-xs'
                        : 'border-sand bg-white text-ink hover:border-sage/50 hover:bg-sage-light/40',
                    ].join(' ')}
                  >
                    <span
                      className={[
                        'inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-md border',
                        isSelected
                          ? 'border-white/40 bg-white text-sage-dark'
                          : 'border-sand-strong bg-cream-dark/50',
                      ].join(' ')}
                    >
                      {isSelected && <CheckIcon className="h-3 w-3" />}
                    </span>
                    <span>{item.name}</span>
                    {isSoon && (
                      <span
                        className={[
                          'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold',
                          isSelected ? 'bg-white/20 text-white' : 'bg-amber-light text-amber',
                        ].join(' ')}
                      >
                        <CalendarIcon className="h-2.5 w-2.5" />
                        Soon
                      </span>
                    )}
                    {!isSoon && !isSelected && (
                      <span className={`h-1.5 w-1.5 rounded-full ${categoryMeta.dotClass}`} />
                    )}
                  </button>
                )
              })}
            </div>
          )}

          {/* Quick add manual ingredient */}
          <form onSubmit={handleAddManualIngredient} className="mt-auto space-y-2.5 border-t border-sand/80 pt-5">
            <label htmlFor="manual-ingredient-input" className="block text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Add an ingredient
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="manual-ingredient-input"
                type="text"
                value={manualInput}
                onChange={(event) => {
                  setManualInput(event.target.value)
                  if (manualError) setManualError('')
                }}
                placeholder="e.g., Potato, Onion, Capsicum, Cheese, Bread..."
                className="flex-1 rounded-xl border border-sand bg-cream-dark/45 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-sage focus:bg-white focus:outline-none focus:ring-4 focus:ring-sage/15"
              />
              <Button type="submit" variant="outline" size="md">
                <PlusIcon className="h-4 w-4 text-sage" />
                <span>Add</span>
              </Button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-xs text-ink-muted cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={saveToPantry}
                  onChange={(event) => setSaveToPantry(event.target.checked)}
                  className="h-3.5 w-3.5 accent-sage cursor-pointer"
                />
                <span>Also save to My Ingredients</span>
              </label>
              {manualError && (
                <p role="alert" className="text-xs font-medium text-danger">{manualError}</p>
              )}
            </div>
          </form>

          {/* Active pool summary */}
          <div className="rounded-2xl border border-sage/25 bg-sage-light/55 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-sage-dark">
              {selectedNames.length > 0
                ? `Subset Focus (${selectedNames.length} selected)`
                : `Auto Mode: Using Entire Pantry (${availableIngredients.length} items)`}
            </p>
            {selectedNames.length > 0 ? (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {selectedNames.map((name) => (
                  <span
                    key={`sel-${name.toLowerCase()}`}
                    className="inline-flex items-center gap-1 rounded-full border border-sage/20 bg-white px-2.5 py-1 text-xs font-semibold text-ink shadow-xs"
                  >
                    <span>{name}</span>
                    <button
                      type="button"
                      onClick={() => toggleIngredient(name)}
                      aria-label={`Remove ${name}`}
                      className="rounded-full p-0.5 text-ink-subtle hover:text-danger cursor-pointer"
                    >
                      <CloseIcon className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-1.5 text-xs text-ink-muted">
                No manual selection required—YumAi will automatically inspect every item
                in your pantry and rank Ready to Cook recipes first.
              </p>
            )}
          </div>
        </div>

        {/* RIGHT: Preferences with Custom YumAi Dropdowns */}
        <div className="flex flex-col space-y-5 rounded-3xl border border-sand bg-white p-5 shadow-[var(--shadow-card)] sm:p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="inline-flex items-center gap-2 text-xl font-bold text-ink">
                <SlidersIcon className="h-4 w-4 text-sage" />
                <span>2. Preferences</span>
              </h2>
              <p className="mt-1 text-xs text-ink-muted">
                Cuisine, diet, cook time, difficulty, and portions.
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs font-semibold text-ink-subtle hover:text-sage cursor-pointer"
            >
              Reset
            </button>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Cuisine
            </p>
            <div className="flex flex-wrap gap-1.5">
              {CUISINE_OPTIONS.map((cuisine) => {
                const isActive = preferences.cuisine === cuisine
                return (
                  <button
                    key={cuisine}
                    type="button"
                    onClick={() => updatePreference('cuisine', cuisine)}
                    aria-pressed={isActive}
                    className={[
                      'rounded-full border px-3 py-1.5 text-xs font-medium transition-all cursor-pointer',
                      isActive
                        ? 'border-sage bg-sage text-white font-semibold shadow-xs'
                        : 'border-sand bg-cream-dark/50 text-ink-muted hover:border-sand-strong hover:text-ink',
                    ].join(' ')}
                  >
                    {cuisine}
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <label htmlFor="pref-dietary-dd" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Dietary preference
            </label>
            <Dropdown
              id="pref-dietary-dd"
              value={preferences.dietary}
              onChange={(val) => updatePreference('dietary', val)}
              options={DIETARY_OPTIONS}
              ariaLabel="Dietary preference"
            />
          </div>

          <div>
            <label htmlFor="pref-time-dd" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Cooking time
            </label>
            <Dropdown
              id="pref-time-dd"
              value={preferences.cookingTime}
              onChange={(val) => updatePreference('cookingTime', val)}
              options={COOKING_TIME_OPTIONS}
              leadingIcon={<ClockIcon className="h-4 w-4" />}
              ariaLabel="Cooking time"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Difficulty
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {DIFFICULTY_OPTIONS.map((level) => {
                  const isActive = preferences.difficulty === level
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => updatePreference('difficulty', level)}
                      aria-pressed={isActive}
                      className={[
                        'rounded-xl border px-2.5 py-2 text-xs font-medium transition-all cursor-pointer',
                        isActive
                          ? 'border-apricot bg-apricot text-white font-semibold shadow-xs'
                          : 'border-sand bg-cream-dark/50 text-ink-muted hover:border-sand-strong hover:text-ink',
                      ].join(' ')}
                    >
                      {level}
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Servings
              </p>
              <div className="flex h-[74px] items-center justify-between rounded-2xl border border-sand bg-cream-dark/50 px-3">
                <button
                  type="button"
                  onClick={() => updatePreference('servings', Math.max(1, preferences.servings - 1))}
                  aria-label="Decrease servings"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-sand bg-white text-ink shadow-xs hover:bg-cream-dark cursor-pointer"
                >
                  <MinusIcon className="h-4 w-4" />
                </button>
                <div className="text-center">
                  <span className="block font-display text-2xl font-bold leading-none text-ink">
                    {preferences.servings}
                  </span>
                  <span className="mt-0.5 block text-[10.5px] text-ink-subtle">
                    {preferences.servings === 1 ? 'person' : 'people'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => updatePreference('servings', Math.min(12, preferences.servings + 1))}
                  aria-label="Increase servings"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-sand bg-white text-ink shadow-xs hover:bg-cream-dark cursor-pointer"
                >
                  <PlusIcon className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {validationError && (
            <div role="alert" className="flex items-start gap-2.5 rounded-2xl border border-danger/25 bg-danger-light px-4 py-3 text-xs font-medium text-danger">
              <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          <div className="mt-auto space-y-2.5 pt-2">
            <Button
              variant="primary"
              size="lg"
              fullWidth
              isLoading={isGenerating}
              onClick={() => handleGenerate({ shuffle: false })}
              className="h-12 shadow-[var(--shadow-card-hover)]"
            >
              {!isGenerating && <SparklesIcon className="h-4 w-4" />}
              <span>
                {isGenerating
                  ? 'Discovering Recipes...'
                  : selectedNames.length > 0
                    ? 'Generate Recipes'
                    : 'Generate From My Pantry'}
              </span>
            </Button>
          </div>
        </div>
      </section>

      {/* Results Section */}
      <div ref={resultsRef} className="scroll-mt-24 space-y-6">
        {isGenerating && <RecipeLoadingState />}

        {!isGenerating && generationError && (
          <section role="alert" className="rounded-3xl border border-danger/25 bg-white px-6 py-10 text-center shadow-[var(--shadow-card)]">
            <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-danger-light text-danger">
              <AlertCircleIcon className="h-6 w-6" />
            </span>
            <h2 className="mt-4 text-xl font-bold text-ink">Unable to generate recipes</h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted">{generationError}</p>
            <div className="mt-5">
              <Button variant="primary" onClick={() => handleGenerate({ shuffle: false })}>
                <RefreshIcon className="h-4 w-4" />
                <span>Try Again</span>
              </Button>
            </div>
          </section>
        )}

        {!isGenerating && !generationError && hasGenerated && (
          <section className="space-y-6">
            {/* Summary + Bucket filter bar */}
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-sand bg-white px-5 py-4 shadow-[var(--shadow-card)] md:flex-row md:items-center">
              <div>
                <h2 className="text-xl font-bold text-ink sm:text-2xl">
                  {generatedRecipes.length} Distinct{' '}
                  {generatedRecipes.length === 1 ? 'Recipe' : 'Recipes'} Discovered
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Matched using{' '}
                  <span className="font-semibold text-ink">
                    {lastUsedSource === 'pantry'
                      ? `your full pantry (${generationMeta?.ingredientCount || 0} items)`
                      : `${generationMeta?.ingredientCount || 0} selected ingredients & subsets`}
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'all', label: `All (${generatedRecipes.length})` },
                  { id: 'ready', label: `Ready (${buckets.ready.length})` },
                  { id: 'almost', label: `Almost (${buckets.almost.length})` },
                  { id: 'explore', label: `Explore (${buckets.explore.length})` },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveBucketFilter(tab.id)
                      setVisibleLimit(PAGE_SIZE)
                    }}
                    className={[
                      'rounded-full border px-3 py-1 text-xs font-semibold transition-all cursor-pointer',
                      activeBucketFilter === tab.id
                        ? 'border-sage bg-sage text-white'
                        : 'border-sand bg-cream-dark/50 text-ink-muted hover:text-ink',
                    ].join(' ')}
                  >
                    {tab.label}
                  </button>
                ))}

                <Button variant="outline" size="sm" onClick={() => handleGenerate({ shuffle: true })}>
                  <RefreshIcon className="h-3.5 w-3.5" />
                  <span>Shuffle</span>
                </Button>
              </div>
            </div>

            {generationMeta?.broadened && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber/25 bg-amber-light px-4 py-3 text-xs text-amber">
                <p>
                  No recipes matched every filter exactly, so YumAi broadened the view to show
                  your closest pantry matches.
                </p>
                <button type="button" onClick={handleResetFilters} className="font-semibold underline cursor-pointer">
                  Reset filters
                </button>
              </div>
            )}

            {/* Categorized sections when viewing All */}
            {activeBucketFilter === 'all' ? (
              <div className="space-y-9">
                {renderBucketGrid(
                  'Ready to Cook',
                  'Every required ingredient is already available in your active pool.',
                  <CheckCircleIcon className="h-5 w-5 text-sage" />,
                  buckets.ready.filter((r) => paginatedRecipes.includes(r)),
                  'border-sage/25 bg-sage-light text-sage-dark',
                )}
                {renderBucketGrid(
                  'Almost There',
                  'Only 1 or 2 additional ingredients needed.',
                  <SparklesIcon className="h-5 w-5 text-apricot" />,
                  buckets.almost.filter((r) => paginatedRecipes.includes(r)),
                  'border-apricot/25 bg-apricot-light text-apricot-dark',
                )}
                {renderBucketGrid(
                  'Explore More',
                  'Uses some of your ingredients—add the missing ones to your Shopping List.',
                  <UtensilsIcon className="h-5 w-5 text-ink-muted" />,
                  buckets.explore.filter((r) => paginatedRecipes.includes(r)),
                  'border-sand bg-cream-dark text-ink-muted',
                )}
              </div>
            ) : paginatedRecipes.length > 0 ? (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {paginatedRecipes.map((recipe, index) => (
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
            ) : (
              <div className="rounded-3xl border border-dashed border-sand-strong bg-white px-6 py-10 text-center">
                <p className="text-sm font-medium text-ink-muted">
                  No recipes in this category yet—try switching tabs or widening filters.
                </p>
              </div>
            )}

            {/* Load more pagination */}
            {hasMore && (
              <div className="flex justify-center pt-2">
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
                >
                  Load More Recipes ({filteredRecipes.length - visibleLimit} remaining)
                </Button>
              </div>
            )}
          </section>
        )}

        {!isGenerating && !generationError && !hasGenerated && (
          <section className="rounded-3xl border border-dashed border-sand-strong bg-white/80 px-6 py-10 text-center">
            <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-sage-light text-sage-dark">
              <UtensilsIcon className="h-6 w-6" />
            </span>
            <h2 className="mt-4 text-lg font-bold text-ink">
              Ready when you are
            </h2>
            <p className="mx-auto mt-1.5 max-w-lg text-sm text-ink-muted">
              Hit <span className="font-semibold text-ink">Generate From My Pantry</span> above
              to discover Ready to Cook, Almost There, and Explore More ideas ranked from your
              actual ingredients.
            </p>
          </section>
        )}
      </div>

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

export default RecipeGeneratorPage
