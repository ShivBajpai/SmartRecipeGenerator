import {
  formatItemQuantity,
  formatPrice,
  getShoppingCategoryMeta,
} from '../utilities/shoppingHelpers'
import { CheckIcon, EditIcon, TrashIcon } from './Icons'

/**
 * Clean, minimal shopping list item row with accessible purchase checkbox,
 * category pill, quantity/unit, optional price, recipe source tags, and actions.
 */
function ShoppingItemRow({ item, onTogglePurchased, onEdit, onDelete }) {
  const categoryMeta = getShoppingCategoryMeta(item.category)
  const quantityLabel = formatItemQuantity(item.quantity, item.unit)
  const hasPrice = typeof item.estimatedPrice === 'number' && Number.isFinite(item.estimatedPrice)

  return (
    <article
      className={[
        'print-card flex items-start gap-3.5 rounded-2xl border p-4 transition-all duration-150',
        item.purchased
          ? 'border-sand/70 bg-cream/55 opacity-80'
          : 'border-sand bg-white shadow-[var(--shadow-card)] hover:border-sand-strong',
      ].join(' ')}
    >
      {/* Accessible purchase checkbox */}
      <button
        type="button"
        role="checkbox"
        aria-checked={item.purchased}
        aria-label={
          item.purchased
            ? `Mark ${item.name} as to buy`
            : `Mark ${item.name} as purchased`
        }
        onClick={() => onTogglePurchased(item.id)}
        className={[
          'mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-all cursor-pointer',
          'focus:outline-none focus-visible:ring-4 focus-visible:ring-sage/25',
          item.purchased
            ? 'border-sage bg-sage text-white'
            : 'border-sand-strong bg-white hover:border-sage/70 hover:bg-sage-light/40',
        ].join(' ')}
      >
        {item.purchased && <CheckIcon className="h-3.5 w-3.5" />}
      </button>

      {/* Main details */}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h3
              className={[
                'font-display text-base font-bold leading-snug',
                item.purchased ? 'text-ink-muted line-through' : 'text-ink',
              ].join(' ')}
            >
              {item.name}
            </h3>

            <span
              className={[
                'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold',
                categoryMeta.badgeClass,
              ].join(' ')}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${categoryMeta.dotClass}`} />
              {categoryMeta.label}
            </span>

            <span
              className={[
                'rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider no-print',
                item.purchased
                  ? 'bg-sage-light text-sage-dark'
                  : 'bg-apricot-light text-apricot-dark',
              ].join(' ')}
            >
              {item.purchased ? 'Purchased' : 'To Buy'}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="rounded-lg border border-sand/70 bg-cream px-2.5 py-0.5 text-xs font-semibold text-ink tabular-nums">
              {quantityLabel}
            </span>
            {hasPrice && (
              <span className="rounded-lg border border-sage/20 bg-sage-light/70 px-2.5 py-0.5 text-xs font-semibold text-sage-dark tabular-nums">
                {formatPrice(item.estimatedPrice)}
              </span>
            )}
          </div>
        </div>

        {/* Optional notes & recipe source provenance */}
        {(item.notes || (item.sources && item.sources.length > 0)) && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
            {item.sources?.map((source) => (
              <span
                key={`${item.id}-${source}`}
                className="inline-flex items-center rounded-md border border-sand bg-cream/70 px-2 py-0.5 text-[11px] font-medium text-ink-muted"
              >
                From: {source}
              </span>
            ))}
            {item.notes && (
              <span className="text-[11.5px] text-ink-subtle">{item.notes}</span>
            )}
          </div>
        )}
      </div>

      {/* Edit & Delete actions */}
      <div className="no-print flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={() => onEdit(item)}
          aria-label={`Edit ${item.name}`}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-sage-light hover:text-sage-dark cursor-pointer"
        >
          <EditIcon className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(item)}
          aria-label={`Delete ${item.name}`}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-danger-light hover:text-danger cursor-pointer"
        >
          <TrashIcon className="h-4 w-4" />
        </button>
      </div>
    </article>
  )
}

export default ShoppingItemRow
