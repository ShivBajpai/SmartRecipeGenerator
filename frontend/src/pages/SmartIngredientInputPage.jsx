import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../components/Button'
import ConfirmDialog from '../components/ConfirmDialog'
import Dropdown from '../components/Dropdown'
import {
  AlertCircleIcon,
  CalendarIcon,
  CheckCircleIcon,
  IngredientsIcon,
  NavIcon,
  PlusIcon,
  ScanIcon,
  SearchIcon,
  SparklesIcon,
} from '../components/Icons'
import IngredientCard from '../components/IngredientCard'
import IngredientFormModal from '../components/IngredientFormModal'
import IngredientScannerModal from '../components/IngredientScannerModal'
import { useIngredients } from '../hooks/useIngredients'
import {
  INGREDIENT_CATEGORIES,
  SORT_OPTIONS,
} from '../utilities/ingredientConstants'
import { filterAndSortIngredients } from '../utilities/ingredientHelpers'

/**
 * Smart Ingredient Management module ("My Kitchen Ingredients").
 * Supports add, edit, delete with confirmation, search, category filters,
 * alphabetical/expiry sorting, image upload preview, and localStorage persistence.
 */
function SmartIngredientInputPage() {
  const {
    ingredients,
    isLoading,
    apiError,
    dataSource,
    refreshIngredients,
    addIngredient,
    addMultipleIngredients,
    updateIngredient,
    deleteIngredient,
    categoryCounts,
    soonExpiringCount,
    storageError,
  } = useIngredients()

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [sortBy, setSortBy] = useState('name-asc')

  const [isFormOpen, setIsFormOpen] = useState(false)
  const [isScannerOpen, setIsScannerOpen] = useState(false)
  const [editingIngredient, setEditingIngredient] = useState(null)
  const [deletingIngredient, setDeletingIngredient] = useState(null)
  const [feedback, setFeedback] = useState('')

  useEffect(() => {
    if (!feedback) return undefined
    const timer = window.setTimeout(() => setFeedback(''), 3200)
    return () => window.clearTimeout(timer)
  }, [feedback])

  const visibleIngredients = useMemo(
    () =>
      filterAndSortIngredients(ingredients, {
        searchQuery,
        category: selectedCategory,
        sortBy,
      }),
    [ingredients, searchQuery, selectedCategory, sortBy],
  )

  const activeCategoryCount = useMemo(
    () => INGREDIENT_CATEGORIES.filter((cat) => categoryCounts[cat.id] > 0).length,
    [categoryCounts],
  )

  const hasActiveFilters = searchQuery.trim() !== '' || selectedCategory !== 'All'

  function handleOpenAdd() {
    setEditingIngredient(null)
    setIsFormOpen(true)
  }

  function handleOpenEdit(ingredient) {
    setEditingIngredient(ingredient)
    setIsFormOpen(true)
  }

  async function handleSaveIngredient(formValues) {
    try {
      if (editingIngredient) {
        await updateIngredient(editingIngredient.id, formValues)
        setFeedback(`Updated "${formValues.name.trim()}" in your kitchen.`)
      } else {
        await addIngredient(formValues)
        setFeedback(`Added "${formValues.name.trim()}" to your kitchen.`)
      }
      setEditingIngredient(null)
    } catch {
      // apiError banner already displays the backend failure message
      setFeedback('')
    }
  }

  async function handleConfirmScannedIngredients(items) {
    const added = await addMultipleIngredients(items)
    if (added.length > 0) {
      setFeedback(
        `Added ${added.length} scanned ${added.length === 1 ? 'ingredient' : 'ingredients'} to your pantry.`,
      )
    }
  }

  async function handleConfirmDelete() {
    if (!deletingIngredient) return
    const removedName = deletingIngredient.name
    try {
      await deleteIngredient(deletingIngredient.id)
      setDeletingIngredient(null)
      setFeedback(`Removed "${removedName}" from your kitchen.`)
    } catch {
      setDeletingIngredient(null)
      setFeedback('')
    }
  }

  function handleClearFilters() {
    setSearchQuery('')
    setSelectedCategory('All')
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-[2.15rem]">
            My Kitchen Ingredients
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-muted sm:text-[15px]">
            Keep track of what&apos;s in your kitchen and discover what you can cook.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <Link to="/recipes" className="hidden md:inline-flex">
            <Button variant="outline" size="md">
              <SparklesIcon className="h-4 w-4 text-apricot" />
              <span>Find Recipes</span>
            </Button>
          </Link>
          <Button
            variant="soft"
            size="md"
            onClick={() => setIsScannerOpen(true)}
          >
            <ScanIcon className="h-4 w-4" />
            <span>Scan Ingredients with AI</span>
          </Button>
          <Button variant="primary" size="md" onClick={handleOpenAdd}>
            <PlusIcon className="h-4 w-4" />
            <span>Add Ingredient</span>
          </Button>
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
            onClick={refreshIngredients}
            className="text-xs font-semibold underline hover:opacity-80 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {isLoading && (
        <p role="status" className="text-xs font-medium text-ink-muted">
          Syncing ingredients with backend...
        </p>
      )}

      {/* Summary metrics */}
      <section
        aria-label="Ingredient inventory summary"
        className="grid gap-3.5 sm:grid-cols-3"
      >
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-sand bg-white px-5 py-4 shadow-[var(--shadow-card)]">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-ink-subtle">
              Total Ingredients
            </p>
            <p className="mt-1 font-display text-3xl font-bold text-ink">
              {ingredients.length}
            </p>
          </div>
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sage-light text-sage-dark">
            <IngredientsIcon className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-sand bg-white px-5 py-4 shadow-[var(--shadow-card)]">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-ink-subtle">
              Active Categories
            </p>
            <p className="mt-1 font-display text-3xl font-bold text-ink">
              {activeCategoryCount}
              <span className="ml-1 font-sans text-sm font-normal text-ink-subtle">
                / {INGREDIENT_CATEGORIES.length}
              </span>
            </p>
          </div>
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cream-dark text-ink-muted">
            <NavIcon name="pantry" className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-sand bg-white px-5 py-4 shadow-[var(--shadow-card)]">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-ink-subtle">
              Dates Within 3 Days
            </p>
            <p className="mt-1 font-display text-3xl font-bold text-ink">
              {soonExpiringCount}
            </p>
          </div>
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-light text-amber">
            <CalendarIcon className="h-5 w-5" />
          </span>
        </div>
      </section>

      {/* Search, sort & category filters */}
      <section
        aria-label="Search and filter ingredients"
        className="space-y-4 rounded-2xl border border-sand bg-white p-4 shadow-[var(--shadow-card)] sm:p-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          {/* Search input */}
          <div className="relative flex-1 min-w-0">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search ingredients by name..."
              aria-label="Search ingredients by name"
              className="w-full rounded-xl border border-sand bg-cream/60 py-2.5 pr-4 pl-10 text-sm text-ink placeholder:text-ink-subtle transition-colors focus:border-sage focus:bg-white focus:outline-none focus:ring-4 focus:ring-sage/15"
            />
          </div>

          {/* Sort dropdown */}
          <div className="shrink-0 sm:w-56">
            <Dropdown
              id="sort-ingredients-dd"
              value={sortBy}
              onChange={setSortBy}
              options={SORT_OPTIONS}
              ariaLabel="Sort ingredients"
            />
          </div>
        </div>

        {/* Category summary / filter chips */}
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
              {ingredients.length}
            </span>
          </button>

          {INGREDIENT_CATEGORIES.map((category) => {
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
                    ? 'border-sage bg-sage text-white shadow-xs font-semibold'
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

      {/* Results header */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
        <p>
          Showing{' '}
          <span className="font-semibold text-ink">{visibleIngredients.length}</span> of{' '}
          <span className="font-semibold text-ink">{ingredients.length}</span>{' '}
          {ingredients.length === 1 ? 'ingredient' : 'ingredients'}
          {selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}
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

      {/* Ingredient grid or empty state */}
      {visibleIngredients.length > 0 ? (
        <section
          aria-label="Ingredient cards"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {visibleIngredients.map((ingredient) => (
            <IngredientCard
              key={ingredient.id}
              ingredient={ingredient}
              onEdit={handleOpenEdit}
              onDelete={setDeletingIngredient}
            />
          ))}
        </section>
      ) : (
        <section className="rounded-3xl border border-dashed border-sand-strong/70 bg-white px-6 py-12 text-center shadow-[var(--shadow-card)] sm:px-10">
          <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-sage-light text-sage-dark">
            {hasActiveFilters ? (
              <SearchIcon className="h-6 w-6" />
            ) : (
              <IngredientsIcon className="h-6 w-6" />
            )}
          </span>
          <h2 className="mt-4 text-xl font-bold text-ink">
            {hasActiveFilters
              ? 'No matching ingredients found'
              : 'Your kitchen inventory is empty'}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-ink-muted">
            {hasActiveFilters
              ? 'Try another search term or reset your category filter to view all items.'
              : 'Start adding vegetables, grains, dairy, and spices to keep track of what you have on hand.'}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            {hasActiveFilters && (
              <Button variant="outline" onClick={handleClearFilters}>
                Clear Filters
              </Button>
            )}
            <Button variant="soft" onClick={() => setIsScannerOpen(true)}>
              <ScanIcon className="h-4 w-4" />
              <span>Scan Ingredients with AI</span>
            </Button>
            <Button variant="primary" onClick={handleOpenAdd}>
              <PlusIcon className="h-4 w-4" />
              <span>Add Ingredient</span>
            </Button>
          </div>
        </section>
      )}

      {/* Subtle persistence note */}
      <p className="text-center text-xs text-ink-subtle">
        {dataSource === 'api'
          ? 'Synced live with the Flask + Firestore backend.'
          : 'Ingredients are stored temporarily in your browser for this frontend preview.'}{' '}
        Expiry dates are shown for tracking only — always inspect food before cooking.
      </p>

      {/* Add / Edit Modal */}
      <IngredientFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false)
          setEditingIngredient(null)
        }}
        onSave={handleSaveIngredient}
        initialIngredient={editingIngredient}
        existingIngredients={ingredients}
      />

      {/* AI Ingredient Scanner Modal */}
      <IngredientScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        existingIngredients={ingredients}
        onConfirmAdd={handleConfirmScannedIngredients}
        onAddManually={() => {
          setIsScannerOpen(false)
          handleOpenAdd()
        }}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deletingIngredient)}
        onClose={() => setDeletingIngredient(null)}
        onConfirm={handleConfirmDelete}
        title="Delete ingredient?"
        message={
          deletingIngredient
            ? `Are you sure you want to remove "${deletingIngredient.name}" from your kitchen inventory? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete Ingredient"
      />
    </div>
  )
}

export default SmartIngredientInputPage
