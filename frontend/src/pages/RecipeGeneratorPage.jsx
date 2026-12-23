import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Button from '../components/Button'
import {
  AlertCircleIcon,
  CalendarIcon,
  CheckIcon,
  ChevronDownIcon,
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

/**
 * AI Recipe Generator module ("What shall we cook today?").
 *
 * Loads kitchen ingredients from useIngredients(), allows multi-selection,
 * searching, quick manual entry, preference filtering, recipe generation via
 * recipeService (currently backed by clearly-labeled sample demo recipes
 * until the Flask Gemini endpoint is available), detailed recipe view with
 * serving scaling, and persistent Favourites.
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

  // Manual ad-hoc ingredients added directly on the generator page (or passed from Leftovers)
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

  // Search & selection state
  const [ingredientSearch, setIngredientSearch] = useState('')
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
    return pantryIngredients.map((item) => item.name)
  })

  // Initialize generator preferences from saved user profile defaults
  const [preferences, setPreferences] = useState(() => ({
    cuisine:
      CUISINE_OPTIONS.includes(savedPreferences.cuisine)
        ? savedPreferences.cuisine
        : DEFAULT_RECIPE_PREFERENCES.cuisine,
    dietary:
      DIETARY_OPTIONS.includes(savedPreferences.dietary)
        ? savedPreferences.dietary
        : DEFAULT_RECIPE_PREFERENCES.dietary,
    cookingTime: savedPreferences.cookingTime || DEFAULT_RECIPE_PREFERENCES.cookingTime,
    difficulty: DEFAULT_RECIPE_PREFERENCES.difficulty,
    servings:
      Number(savedPreferences.servings) >= 1 && Number(savedPreferences.servings) <= 12
        ? Number(savedPreferences.servings)
        : DEFAULT_RECIPE_PREFERENCES.servings,
  }))

  // Generation state
  const [isGenerating, setIsGenerating] = useState(false)
  const [hasGenerated, setHasGenerated] = useState(false)
  const [generatedRecipes, setGeneratedRecipes] = useState([])
  const [generationMeta, setGenerationMeta] = useState(null)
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

  // Combined available ingredients (pantry + ad-hoc custom items, deduplicated)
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

  // Filtered list for ingredient search box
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
      if (exists) {
        return prev.filter((item) => item.trim().toLowerCase() !== key)
      }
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
          setManualError('Could not save to My Ingredients on the backend. Uncheck "Also save" to use temporarily.')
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

    // Always select the newly added / matched ingredient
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
    if (selectedNames.length === 0) {
      setValidationError(
        'Please select or add at least one ingredient before generating recipes.',
      )
      setGenerationError('')
      return
    }

    setValidationError('')
    setGenerationError('')
    setIsGenerating(true)
    setHasGenerated(true)

    // Gently bring loading state into view on smaller viewports
    window.setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 80)

    try {
      const response = await generateRecipes({
        ingredients: selectedNames,
        preferences,
        shuffle: Boolean(options.shuffle),
      })

      // Guard against duplicate recipe entries defensively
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
        exactMatchCount: response.meta?.exactMatchCount ?? uniqueRecipes.length,
        totalCatalogSize: response.meta?.totalCatalogSize ?? uniqueRecipes.length,
        ingredientCount: selectedNames.length,
      })
    } catch (error) {
      setGeneratedRecipes([])
      setGenerationMeta(null)
      setGenerationError(
        error?.message ||
          'We could not generate recipes right now. Please try again in a moment.',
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

  const activeFilterSummary = useMemo(() => {
    const parts = []
    if (preferences.cuisine !== 'Any cuisine') parts.push(preferences.cuisine)
    if (preferences.dietary !== 'No preference') parts.push(preferences.dietary)
    if (preferences.cookingTime !== 'any') {
      const match = COOKING_TIME_OPTIONS.find(
        (opt) => opt.value === preferences.cookingTime,
      )
      if (match) parts.push(match.label)
    }
    if (preferences.difficulty !== 'Any') parts.push(`${preferences.difficulty} difficulty`)
    parts.push(
      `${preferences.servings} ${preferences.servings === 1 ? 'serving' : 'servings'}`,
    )
    return parts.join(' · ')
  }, [preferences])

  return (
    <div className="space-y-8">
      {/* Editorial Hero Header */}
      <section className="relative overflow-hidden rounded-3xl border border-sand bg-white p-6 shadow-[var(--shadow-card)] sm:p-8 lg:p-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-sage-light/85 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-32 h-56 w-56 rounded-full bg-apricot-light/75 blur-3xl"
        />

        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-sage/15 bg-sage-light px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-sage-dark">
                <span className="h-1.5 w-1.5 rounded-full bg-sage" />
                AI Recipe Generator
              </span>
              {!apiConfigured && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-apricot/25 bg-apricot-light px-3 py-1 text-[11px] font-semibold text-apricot-dark">
                  <SparklesIcon className="h-3 w-3" />
                  Demo Mode · Sample Recipes
                </span>
              )}
            </div>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-ink sm:text-[2.45rem] sm:leading-[1.12]">
              What shall we cook today?
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-muted sm:text-base">
              Turn your everyday ingredients into something delicious. Pick what&apos;s
              on hand, set your preferences, and discover tailored meal ideas.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link to="/ingredients">
              <Button variant="outline" size="sm">
                <IngredientsIcon className="h-4 w-4 text-sage" />
                <span>
                  My Ingredients ({pantryIngredients.length})
                </span>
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

      {/* Subtle status toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-5 z-40 flex items-center gap-2 rounded-2xl border border-sage/25 bg-ink px-4 py-3 text-xs font-medium text-white shadow-lg sm:right-6 sm:text-sm animate-fade-up"
        >
          <SparklesIcon className="h-4 w-4 shrink-0 text-apricot" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Allergy safety reminder when user has listed allergies */}
      {savedPreferences.allergies?.length > 0 && (
        <div
          role="note"
          className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-danger/25 bg-danger-light/60 px-4 py-3 text-xs text-ink"
        >
          <div className="flex items-start gap-2.5">
            <ShieldAlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
            <p className="leading-relaxed">
              <span className="font-bold text-danger">Allergy reminder:</span> You
              listed <span className="font-semibold">{savedPreferences.allergies.join(', ')}</span>.
              Always inspect every recipe ingredient and product label—this app never
              guarantees allergen-free safety.
            </p>
          </div>
          <Link to="/settings" className="shrink-0 font-semibold text-danger underline">
            Edit allergies
          </Link>
        </div>
      )}

      {/* Generator Studio Grid */}
      <section
        aria-label="Ingredient selection and recipe preferences"
        className="grid gap-6 lg:grid-cols-12"
      >
        {/* LEFT: Ingredient Picker */}
        <div className="flex flex-col space-y-5 rounded-3xl border border-sand bg-white p-5 shadow-[var(--shadow-card)] sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-ink">
                1. Choose Your Ingredients
              </h2>
              <p className="mt-1 text-xs text-ink-muted sm:text-sm">
                Loaded from your kitchen inventory. Tap items to include or exclude them.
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
              <span aria-hidden="true" className="text-sand-strong">
                ·
              </span>
              <button
                type="button"
                onClick={handleClearSelection}
                disabled={selectedNames.length === 0}
                className="font-semibold text-ink-muted hover:text-ink disabled:opacity-40 cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>

          {/* Search available ingredients */}
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
            <input
              type="search"
              value={ingredientSearch}
              onChange={(event) => setIngredientSearch(event.target.value)}
              placeholder="Search your kitchen ingredients..."
              aria-label="Search available ingredients"
              className="w-full rounded-xl border border-sand bg-cream/60 py-2.5 pr-4 pl-10 text-sm text-ink placeholder:text-ink-subtle transition-colors focus:border-sage focus:bg-white focus:outline-none focus:ring-4 focus:ring-sage/15"
            />
          </div>

          {/* Selectable ingredient chips */}
          {availableIngredients.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-sand-strong/70 bg-cream/40 px-5 py-8 text-center">
              <p className="text-sm font-medium text-ink">
                No ingredients in your pantry yet
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Add one manually below or stock up on the{' '}
                <Link to="/ingredients" className="font-semibold text-sage underline">
                  My Ingredients
                </Link>{' '}
                page.
              </p>
            </div>
          ) : visibleIngredients.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-sand bg-cream/40 px-5 py-6 text-center">
              <p className="text-sm text-ink-muted">
                No pantry items match &ldquo;{ingredientSearch}&rdquo;. You can add it
                manually below.
              </p>
            </div>
          ) : (
            <div
              role="group"
              aria-label="Available kitchen ingredients"
              className="flex flex-wrap gap-2"
            >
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
                      'group inline-flex items-center gap-2 rounded-2xl border px-3.5 py-2 text-sm font-medium transition-all duration-150 cursor-pointer',
                      'focus:outline-none focus-visible:ring-4 focus-visible:ring-sage/20',
                      isSelected
                        ? 'border-sage bg-sage text-white shadow-xs'
                        : 'border-sand bg-white text-ink hover:border-sage/50 hover:bg-sage-light/35',
                    ].join(' ')}
                  >
                    <span
                      className={[
                        'inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-md border transition-colors',
                        isSelected
                          ? 'border-white/40 bg-white text-sage-dark'
                          : 'border-sand-strong bg-cream/60',
                      ].join(' ')}
                      aria-hidden="true"
                    >
                      {isSelected && <CheckIcon className="h-3 w-3" />}
                    </span>

                    <span>{item.name}</span>

                    {isSoon && (
                      <span
                        title={expiryInfo.label}
                        className={[
                          'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold',
                          isSelected
                            ? 'bg-white/20 text-white'
                            : 'bg-amber-light text-amber',
                        ].join(' ')}
                      >
                        <CalendarIcon className="h-2.5 w-2.5" />
                        Soon
                      </span>
                    )}

                    {!isSoon && !isSelected && (
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 rounded-full ${categoryMeta.dotClass}`}
                      />
                    )}
                  </button>
                )
              })}
            </div>
          )}

          {/* Add ingredient manually */}
          <form
            onSubmit={handleAddManualIngredient}
            className="mt-auto space-y-2.5 border-t border-sand/70 pt-5"
          >
            <label
              htmlFor="manual-ingredient-input"
              className="block text-xs font-semibold uppercase tracking-wider text-ink-subtle"
            >
              Add another ingredient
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
                placeholder="e.g., Eggs, Garlic, Chicken, Pasta, Cheese..."
                className="flex-1 rounded-xl border border-sand bg-cream/55 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle transition-colors focus:border-sage focus:bg-white focus:outline-none focus:ring-4 focus:ring-sage/15"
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
                  className="h-3.5 w-3.5 rounded border-sand-strong accent-sage cursor-pointer"
                />
                <span>Also save to My Ingredients</span>
              </label>

              {manualError && (
                <p role="alert" className="text-xs font-medium text-danger">
                  {manualError}
                </p>
              )}
            </div>
          </form>

          {/* Selected Ingredient Summary */}
          <div className="rounded-2xl border border-sage/20 bg-sage-light/45 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-sage-dark">
                Selected Summary ({selectedNames.length})
              </p>
              {selectedNames.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearSelection}
                  className="text-[11px] font-semibold text-sage-dark/80 hover:text-sage-dark cursor-pointer"
                >
                  Clear all
                </button>
              )}
            </div>

            {selectedNames.length > 0 ? (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {selectedNames.map((name) => (
                  <span
                    key={`selected-${name.toLowerCase()}`}
                    className="inline-flex items-center gap-1 rounded-full border border-sage/20 bg-white px-2.5 py-1 text-xs font-semibold text-ink shadow-xs"
                  >
                    <span>{name}</span>
                    <button
                      type="button"
                      onClick={() => toggleIngredient(name)}
                      aria-label={`Remove ${name} from selection`}
                      className="rounded-full p-0.5 text-ink-subtle hover:bg-cream-dark hover:text-danger cursor-pointer"
                    >
                      <CloseIcon className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs text-ink-muted">
                No ingredients selected yet. Pick items above to start matching recipes.
              </p>
            )}
          </div>
        </div>

        {/* RIGHT: Preferences & Generate CTA */}
        <div className="flex flex-col space-y-5 rounded-3xl border border-sand bg-white p-5 shadow-[var(--shadow-card)] sm:p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="inline-flex items-center gap-2 text-xl font-bold text-ink">
                <SlidersIcon className="h-4 w-4 text-sage" />
                <span>2. Preferences</span>
              </h2>
              <p className="mt-1 text-xs text-ink-muted">
                Fine-tune style, diet, time, difficulty, and portions.
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs font-semibold text-ink-subtle hover:text-sage-dark cursor-pointer"
            >
              Reset
            </button>
          </div>

          {/* Cuisine pills */}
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
                        : 'border-sand bg-cream/55 text-ink-muted hover:border-sand-strong hover:text-ink',
                    ].join(' ')}
                  >
                    {cuisine}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Dietary preference */}
          <div>
            <label
              htmlFor="pref-dietary"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-subtle"
            >
              Dietary preference
            </label>
            <div className="relative">
              <select
                id="pref-dietary"
                value={preferences.dietary}
                onChange={(event) => updatePreference('dietary', event.target.value)}
                className="w-full appearance-none rounded-xl border border-sand bg-cream/55 py-2.5 pr-9 pl-3.5 text-sm font-medium text-ink transition-colors focus:border-sage focus:bg-white focus:outline-none focus:ring-4 focus:ring-sage/15 cursor-pointer"
              >
                {DIETARY_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
            </div>
          </div>

          {/* Cooking time */}
          <div>
            <label
              htmlFor="pref-time"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-subtle"
            >
              Cooking time
            </label>
            <div className="relative">
              <ClockIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
              <select
                id="pref-time"
                value={preferences.cookingTime}
                onChange={(event) => updatePreference('cookingTime', event.target.value)}
                className="w-full appearance-none rounded-xl border border-sand bg-cream/55 py-2.5 pr-9 pl-10 text-sm font-medium text-ink transition-colors focus:border-sage focus:bg-white focus:outline-none focus:ring-4 focus:ring-sage/15 cursor-pointer"
              >
                {COOKING_TIME_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
            </div>
          </div>

          {/* Difficulty & Servings side by side */}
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
                          : 'border-sand bg-cream/55 text-ink-muted hover:border-sand-strong hover:text-ink',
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
              <div className="flex h-[74px] items-center justify-between rounded-2xl border border-sand bg-cream/55 px-3">
                <button
                  type="button"
                  onClick={() =>
                    updatePreference('servings', Math.max(1, preferences.servings - 1))
                  }
                  aria-label="Decrease servings"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-sand bg-white text-ink shadow-xs transition-colors hover:bg-cream-dark cursor-pointer"
                >
                  <MinusIcon className="h-4 w-4" />
                </button>
                <div className="text-center">
                  <span className="block font-display text-2xl font-bold leading-none text-ink">
                    {preferences.servings}
                  </span>
                  <span className="mt-0.5 block text-[10.5px] font-medium text-ink-subtle">
                    {preferences.servings === 1 ? 'person' : 'people'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updatePreference('servings', Math.min(12, preferences.servings + 1))
                  }
                  aria-label="Increase servings"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-sand bg-white text-ink shadow-xs transition-colors hover:bg-cream-dark cursor-pointer"
                >
                  <PlusIcon className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Validation alert */}
          {validationError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-danger/25 bg-danger-light px-4 py-3 text-xs font-medium text-danger"
            >
              <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          {/* Primary Generate Button */}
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
              <span>{isGenerating ? 'Generating Recipes...' : 'Generate Recipes'}</span>
            </Button>

            <p className="text-center text-[11px] leading-relaxed text-ink-subtle">
              {apiConfigured
                ? 'Connected to backend AI recipe service.'
                : 'Using curated sample recipes for frontend demonstration until backend AI is ready.'}
            </p>
          </div>
        </div>
      </section>

      {/* Results Area */}
      <div ref={resultsRef} className="scroll-mt-24 space-y-5">
        {isGenerating && <RecipeLoadingState />}

        {!isGenerating && generationError && (
          <section
            role="alert"
            className="rounded-3xl border border-danger/25 bg-white px-6 py-10 text-center shadow-[var(--shadow-card)]"
          >
            <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-danger-light text-danger">
              <AlertCircleIcon className="h-6 w-6" />
            </span>
            <h2 className="mt-4 text-xl font-bold text-ink">
              Something went wrong
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted">
              {generationError}
            </p>
            <div className="mt-5">
              <Button variant="primary" onClick={() => handleGenerate({ shuffle: false })}>
                <RefreshIcon className="h-4 w-4" />
                <span>Try Again</span>
              </Button>
            </div>
          </section>
        )}

        {!isGenerating && !generationError && hasGenerated && (
          <section aria-labelledby="recipe-results-heading" className="space-y-5">
            {/* Results Header */}
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-sand bg-white px-5 py-4 shadow-[var(--shadow-card)] sm:flex-row sm:items-center">
              <div className="min-w-0">
                <h2
                  id="recipe-results-heading"
                  className="text-xl font-bold text-ink sm:text-2xl"
                >
                  {generatedRecipes.length}{' '}
                  {generatedRecipes.length === 1 ? 'Recipe Idea' : 'Recipe Ideas'} Found
                </h2>
                <p className="mt-0.5 truncate text-xs text-ink-muted">
                  {activeFilterSummary}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleGenerate({ shuffle: true })}
                >
                  <RefreshIcon className="h-3.5 w-3.5" />
                  <span>Regenerate</span>
                </Button>
              </div>
            </div>

            {/* Honest notice if broadened due to no exact match */}
            {generationMeta?.broadened && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber/25 bg-amber-light px-4 py-3 text-xs text-amber sm:text-sm">
                <div className="flex items-start gap-2.5">
                  <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>
                    No sample recipes matched every selected filter exactly, so we&apos;re
                    showing the closest pantry matches from our demo collection instead.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="shrink-0 font-semibold underline hover:opacity-80 cursor-pointer"
                >
                  Reset filters
                </button>
              </div>
            )}

            {/* Recipe Card Grid */}
            {generatedRecipes.length > 0 ? (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {generatedRecipes.map((recipe, index) => (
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
              <div className="rounded-3xl border border-dashed border-sand-strong/70 bg-white px-6 py-12 text-center shadow-[var(--shadow-card)]">
                <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-sage-light text-sage-dark">
                  <UtensilsIcon className="h-6 w-6" />
                </span>
                <h3 className="mt-4 text-xl font-bold text-ink">
                  No matching recipes found
                </h3>
                <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted">
                  Try widening your cuisine, dietary, or cooking time preferences to see
                  more ideas.
                </p>
                <div className="mt-5">
                  <Button variant="outline" onClick={handleResetFilters}>
                    Reset Preferences
                  </Button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Helpful initial empty state before first click */}
        {!isGenerating && !generationError && !hasGenerated && (
          <section className="rounded-3xl border border-dashed border-sand-strong/70 bg-white/80 px-6 py-10 text-center sm:px-10">
            <span className="mx-auto inline-flex h-13 w-13 items-center justify-center rounded-2xl bg-cream-dark text-sage-dark">
              <UtensilsIcon className="h-6 w-6" />
            </span>
            <h2 className="mt-4 text-lg font-bold text-ink sm:text-xl">
              Your recipe suggestions will appear here
            </h2>
            <p className="mx-auto mt-1.5 max-w-lg text-sm text-ink-muted">
              Select your available ingredients above, pick your preferred cuisine and
              cooking time, then click <span className="font-semibold text-ink">Generate Recipes</span> to get matched dish ideas with step-by-step instructions.
            </p>
          </section>
        )}
      </div>

      {/* Recipe Details Modal */}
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
