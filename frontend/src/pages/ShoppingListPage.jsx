import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../components/Button'
import ConfirmDialog from '../components/ConfirmDialog'
import {
  CheckCircleIcon,
  ChevronDownIcon,
  CopyIcon,
  PlusIcon,
  PrinterIcon,
  SearchIcon,
  ShoppingListIcon,
  SparklesIcon,
  TrashIcon,
} from '../components/Icons'
import ShoppingFormModal from '../components/ShoppingFormModal'
import ShoppingItemRow from '../components/ShoppingItemRow'
import { useShoppingList } from '../hooks/useShoppingList'
import {
  SHOPPING_CATEGORIES,
  SHOPPING_SORT_OPTIONS,
  SHOPPING_STATUS_OPTIONS,
} from '../utilities/shoppingConstants'
import {
  filterAndSortShoppingItems,
  formatPrice,
  formatShoppingListAsText,
  groupItemsByCategory,
} from '../utilities/shoppingHelpers'

/**
 * Smart Shopping List module ("Your Smart Shopping List").
 * Integrates seamlessly with My Ingredients, RecipeDetailModal ("Add Missing Ingredients"),
 * Leftover Food Manager suggestions, and the Dashboard summary count.
 */
function ShoppingListPage() {
  const {
    items,
    addItem,
    updateItem,
    deleteItem,
    togglePurchased,
    markAllPurchased,
    clearPurchased,
    clearAll,
    categoryCounts,
    pendingCount,
    purchasedCount,
    estimatedTotalCost,
  } = useShoppingList()

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [selectedStatus, setSelectedStatus] = useState('All')
  const [sortBy, setSortBy] = useState('name-asc')
  const [groupByCategory, setGroupByCategory] = useState(true)

  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [deletingItem, setDeletingItem] = useState(null)
  const [isClearAllOpen, setIsClearAllOpen] = useState(false)
  const [feedback, setFeedback] = useState('')

  useEffect(() => {
    if (!feedback) return undefined
    const timer = window.setTimeout(() => setFeedback(''), 3200)
    return () => window.clearTimeout(timer)
  }, [feedback])

  const filteredItems = useMemo(
    () =>
      filterAndSortShoppingItems(items, {
        searchQuery,
        category: selectedCategory,
        status: selectedStatus,
        sortBy,
      }),
    [items, searchQuery, selectedCategory, selectedStatus, sortBy],
  )

  const toBuyItems = useMemo(
    () => filteredItems.filter((item) => !item.purchased),
    [filteredItems],
  )

  const purchasedItems = useMemo(
    () => filteredItems.filter((item) => item.purchased),
    [filteredItems],
  )

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'All' ||
    selectedStatus !== 'All'

  function handleOpenAdd() {
    setEditingItem(null)
    setIsFormOpen(true)
  }

  function handleOpenEdit(item) {
    setEditingItem(item)
    setIsFormOpen(true)
  }

  function handleSaveItem(formValues) {
    if (editingItem) {
      updateItem(editingItem.id, formValues)
      setFeedback(`Updated "${formValues.name.trim()}".`)
    } else {
      addItem(formValues)
      setFeedback(`Added "${formValues.name.trim()}" to your shopping list.`)
    }
    setEditingItem(null)
  }

  function handleConfirmDelete() {
    if (!deletingItem) return
    const removed = deletingItem.name
    deleteItem(deletingItem.id)
    setDeletingItem(null)
    setFeedback(`Removed "${removed}" from your shopping list.`)
  }

  function handleMarkAllPurchased() {
    markAllPurchased()
    setFeedback('Marked all items as purchased.')
  }

  function handleClearPurchased() {
    clearPurchased()
    setFeedback('Cleared purchased items.')
  }

  function handleConfirmClearAll() {
    clearAll()
    setIsClearAllOpen(false)
    setFeedback('Cleared your entire shopping list.')
  }

  async function handleCopyList() {
    const text = formatShoppingListAsText(items, estimatedTotalCost)
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text)
      } else {
        const helper = document.createElement('textarea')
        helper.value = text
        document.body.appendChild(helper)
        helper.select()
        document.execCommand('copy')
        document.body.removeChild(helper)
      }
      setFeedback('Shopping list copied to clipboard.')
    } catch {
      setFeedback('Could not access clipboard. Try using Print instead.')
    }
  }

  function handlePrintList() {
    window.print()
  }

  function handleClearFilters() {
    setSearchQuery('')
    setSelectedCategory('All')
    setSelectedStatus('All')
  }

  function renderItemCollection(list) {
    if (!groupByCategory) {
      return (
        <div className="space-y-2.5">
          {list.map((item) => (
            <ShoppingItemRow
              key={item.id}
              item={item}
              onTogglePurchased={togglePurchased}
              onEdit={handleOpenEdit}
              onDelete={setDeletingItem}
            />
          ))}
        </div>
      )
    }

    const groups = groupItemsByCategory(list)
    return (
      <div className="space-y-5">
        {groups.map(({ category, items: groupItems }) => (
          <div key={category.id} className="space-y-2.5">
            <div className="flex items-center gap-2 px-1">
              <span className={`h-2 w-2 rounded-full ${category.dotClass}`} />
              <h3 className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                {category.label}
              </h3>
              <span className="rounded-full bg-cream-dark px-1.5 py-0.5 text-[10px] font-semibold text-ink-subtle">
                {groupItems.length}
              </span>
            </div>
            <div className="space-y-2.5">
              {groupItems.map((item) => (
                <ShoppingItemRow
                  key={item.id}
                  item={item}
                  onTogglePurchased={togglePurchased}
                  onEdit={handleOpenEdit}
                  onDelete={setDeletingItem}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-7">
      {/* Header */}
      <section className="relative overflow-hidden rounded-3xl border border-sand bg-white p-6 shadow-[var(--shadow-card)] print-card sm:p-8 lg:p-9">
        <div
          aria-hidden="true"
          className="no-print pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-sage-light/85 blur-3xl"
        />
        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <span className="no-print inline-flex items-center gap-2 rounded-full border border-sage/15 bg-sage-light px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-sage-dark">
              <ShoppingListIcon className="h-3.5 w-3.5" />
              Smart Shopping List
            </span>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-ink sm:text-[2.35rem] sm:leading-[1.12]">
              Your Smart Shopping List
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-muted sm:text-base">
              Everything you need for your next delicious creation, all in one place.
            </p>
          </div>

          <div className="no-print flex shrink-0 flex-wrap items-center gap-2.5">
            <Button variant="primary" size="md" onClick={handleOpenAdd}>
              <PlusIcon className="h-4 w-4" />
              <span>Add Item</span>
            </Button>
          </div>
        </div>
      </section>

      {/* Feedback banner */}
      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className="no-print flex items-center gap-2.5 rounded-2xl border border-sage/25 bg-sage-light px-4 py-3 text-sm font-medium text-sage-dark"
        >
          <CheckCircleIcon className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Summary KPI cards */}
      <section
        aria-label="Shopping list summary"
        className={`grid gap-3.5 sm:grid-cols-2 ${estimatedTotalCost !== null ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}
      >
        <div className="print-card flex items-center justify-between gap-3 rounded-2xl border border-sand bg-white px-5 py-4 shadow-[var(--shadow-card)]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
              Total Items
            </p>
            <p className="mt-1 font-display text-3xl font-bold text-ink">
              {items.length}
            </p>
          </div>
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sage-light text-sage-dark">
            <ShoppingListIcon className="h-5 w-5" />
          </span>
        </div>

        <div className="print-card flex items-center justify-between gap-3 rounded-2xl border border-sand bg-white px-5 py-4 shadow-[var(--shadow-card)]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
              Pending Items
            </p>
            <p className="mt-1 font-display text-3xl font-bold text-ink">
              {pendingCount}
            </p>
          </div>
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-apricot-light text-apricot-dark">
            <PlusIcon className="h-5 w-5" />
          </span>
        </div>

        <div className="print-card flex items-center justify-between gap-3 rounded-2xl border border-sand bg-white px-5 py-4 shadow-[var(--shadow-card)]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
              Purchased Items
            </p>
            <p className="mt-1 font-display text-3xl font-bold text-ink">
              {purchasedCount}
            </p>
          </div>
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sage-light text-sage-dark">
            <CheckCircleIcon className="h-5 w-5" />
          </span>
        </div>

        {estimatedTotalCost !== null && (
          <div className="print-card flex items-center justify-between gap-3 rounded-2xl border border-sand bg-white px-5 py-4 shadow-[var(--shadow-card)]">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                Estimated Total
              </p>
              <p className="mt-1 font-display text-3xl font-bold text-ink tabular-nums">
                {formatPrice(estimatedTotalCost)}
              </p>
            </div>
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-light text-amber font-display text-lg font-bold">
              ₹
            </span>
          </div>
        )}
      </section>

      {/* Bulk Actions Toolbar */}
      {items.length > 0 && (
        <section
          aria-label="Shopping list actions"
          className="no-print flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-sand bg-white px-4 py-3 shadow-[var(--shadow-card)]"
        >
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleMarkAllPurchased}
              disabled={pendingCount === 0}
            >
              <CheckCircleIcon className="h-3.5 w-3.5 text-sage" />
              <span>Mark All Purchased</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleClearPurchased}
              disabled={purchasedCount === 0}
            >
              <span>Clear Purchased</span>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsClearAllOpen(true)}
              className="text-danger hover:bg-danger-light hover:text-danger"
            >
              <TrashIcon className="h-3.5 w-3.5" />
              <span>Clear Entire List</span>
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleCopyList}>
              <CopyIcon className="h-3.5 w-3.5" />
              <span>Copy List</span>
            </Button>
            <Button variant="outline" size="sm" onClick={handlePrintList}>
              <PrinterIcon className="h-3.5 w-3.5" />
              <span>Print List</span>
            </Button>
          </div>
        </section>
      )}

      {/* Search, filter, sort & group controls */}
      {items.length > 0 && (
        <section
          aria-label="Search and organize shopping list"
          className="no-print space-y-4 rounded-3xl border border-sand bg-white p-4 shadow-[var(--shadow-card)] sm:p-5"
        >
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative min-w-0 flex-1">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search items, notes, or recipe names..."
                aria-label="Search shopping items by name"
                className="w-full rounded-xl border border-sand bg-cream/60 py-2.5 pr-4 pl-10 text-sm text-ink placeholder:text-ink-subtle transition-colors focus:border-sage focus:bg-white focus:outline-none focus:ring-4 focus:ring-sage/15"
              />
            </div>

            <div className="relative shrink-0 md:w-44">
              <select
                value={selectedStatus}
                onChange={(event) => setSelectedStatus(event.target.value)}
                aria-label="Filter items by status"
                className="w-full appearance-none rounded-xl border border-sand bg-cream/60 py-2.5 pr-9 pl-3.5 text-sm font-medium text-ink focus:border-sage focus:bg-white focus:outline-none focus:ring-4 focus:ring-sage/15 cursor-pointer"
              >
                {SHOPPING_STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
            </div>

            <div className="relative shrink-0 md:w-48">
              <select
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
                aria-label="Sort shopping items"
                className="w-full appearance-none rounded-xl border border-sand bg-cream/60 py-2.5 pr-9 pl-3.5 text-sm font-medium text-ink focus:border-sage focus:bg-white focus:outline-none focus:ring-4 focus:ring-sage/15 cursor-pointer"
              >
                {SHOPPING_SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
            </div>

            <label className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-sand bg-cream/55 px-3.5 py-2.5 text-xs font-semibold text-ink cursor-pointer select-none">
              <input
                type="checkbox"
                checked={groupByCategory}
                onChange={(event) => setGroupByCategory(event.target.checked)}
                className="h-3.5 w-3.5 accent-sage cursor-pointer"
              />
              <span>Group by category</span>
            </label>
          </div>

          {/* Category filter chips */}
          <div className="flex flex-wrap items-center gap-1.5 border-t border-sand/60 pt-4">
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
                {items.length}
              </span>
            </button>

            {SHOPPING_CATEGORIES.map((category) => {
              const count = categoryCounts[category.id] || 0
              const isActive = selectedCategory === category.id
              if (count === 0 && !isActive) return null
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => setSelectedCategory(category.id)}
                  className={[
                    'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all cursor-pointer',
                    isActive
                      ? 'border-sage bg-sage font-semibold text-white shadow-xs'
                      : 'border-sand bg-white text-ink-muted hover:border-sand-strong hover:text-ink',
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
      )}

      {/* Main List Sections or Empty States */}
      {items.length === 0 ? (
        <section className="rounded-3xl border border-dashed border-sand-strong/70 bg-white px-6 py-14 text-center shadow-[var(--shadow-card)] sm:px-10">
          <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-sage-light text-sage-dark">
            <ShoppingListIcon className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-xl font-bold text-ink">
            Your shopping list is empty
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-ink-muted">
            Add groceries manually or open any recipe to send its missing ingredients
            straight here in one click.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <Button variant="primary" onClick={handleOpenAdd}>
              <PlusIcon className="h-4 w-4" />
              <span>Add First Item</span>
            </Button>
            <Link to="/recipes">
              <Button variant="outline">
                <SparklesIcon className="h-4 w-4 text-apricot" />
                <span>Explore Recipes</span>
              </Button>
            </Link>
          </div>
        </section>
      ) : filteredItems.length === 0 ? (
        <section className="rounded-3xl border border-dashed border-sand-strong/70 bg-white px-6 py-12 text-center shadow-[var(--shadow-card)]">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-cream-dark text-ink-muted">
            <SearchIcon className="h-5 w-5" />
          </span>
          <h2 className="mt-3 text-lg font-bold text-ink">
            No matching items found
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Try clearing your search term or resetting your filters.
          </p>
          {hasActiveFilters && (
            <div className="mt-5">
              <Button variant="outline" onClick={handleClearFilters}>
                Clear Filters
              </Button>
            </div>
          )}
        </section>
      ) : (
        <div className="space-y-8">
          {/* To Buy Section */}
          {(selectedStatus === 'All' || selectedStatus === 'pending') && (
            <section aria-labelledby="to-buy-heading" className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 id="to-buy-heading" className="text-xl font-bold text-ink">
                  To Buy{' '}
                  <span className="ml-1 font-sans text-sm font-semibold text-apricot-dark">
                    ({toBuyItems.length})
                  </span>
                </h2>
              </div>

              {toBuyItems.length > 0 ? (
                renderItemCollection(toBuyItems)
              ) : (
                <div className="rounded-2xl border border-dashed border-sage/30 bg-sage-light/35 px-5 py-6 text-center text-sm font-medium text-sage-dark">
                  Everything on your list has been picked up!
                </div>
              )}
            </section>
          )}

          {/* Already Purchased Section */}
          {(selectedStatus === 'All' || selectedStatus === 'purchased') &&
            purchasedItems.length > 0 && (
              <section aria-labelledby="purchased-heading" className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 id="purchased-heading" className="text-xl font-bold text-ink-muted">
                    Already Purchased{' '}
                    <span className="ml-1 font-sans text-sm font-semibold text-sage-dark">
                      ({purchasedItems.length})
                    </span>
                  </h2>
                  <button
                    type="button"
                    onClick={handleClearPurchased}
                    className="no-print text-xs font-semibold text-ink-subtle hover:text-danger cursor-pointer"
                  >
                    Clear purchased
                  </button>
                </div>

                {renderItemCollection(purchasedItems)}
              </section>
            )}
        </div>
      )}

      {/* Persistence note */}
      <p className="no-print text-center text-xs text-ink-subtle">
        Items are stored temporarily in your browser via localStorage until the Flask
        backend API is connected.
      </p>

      {/* Modals */}
      <ShoppingFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false)
          setEditingItem(null)
        }}
        onSave={handleSaveItem}
        initialItem={editingItem}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingItem)}
        onClose={() => setDeletingItem(null)}
        onConfirm={handleConfirmDelete}
        title="Delete shopping item?"
        message={
          deletingItem
            ? `Remove "${deletingItem.name}" from your shopping list?`
            : ''
        }
        confirmLabel="Delete Item"
      />

      <ConfirmDialog
        isOpen={isClearAllOpen}
        onClose={() => setIsClearAllOpen(false)}
        onConfirm={handleConfirmClearAll}
        title="Clear entire shopping list?"
        message="This will remove all pending and purchased items from your shopping list. This action cannot be undone."
        confirmLabel="Clear Entire List"
      />
    </div>
  )
}

export default ShoppingListPage
