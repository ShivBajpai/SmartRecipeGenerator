import {
  formatQuantity,
  getCategoryMeta,
  getExpiryInfo,
} from '../utilities/ingredientHelpers'
import { CalendarIcon, EditIcon, NavIcon, TrashIcon } from './Icons'

/**
 * Reusable ingredient card displaying optional image preview (or category icon art),
 * quantity, unit, neutral expiry date info, and edit/delete actions.
 */
function IngredientCard({ ingredient, onEdit, onDelete }) {
  const categoryMeta = getCategoryMeta(ingredient.category)
  const expiryInfo = getExpiryInfo(ingredient.expiryDate)
  const quantityLabel = formatQuantity(ingredient.quantity, ingredient.unit)

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-sand bg-white shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:border-sand-strong hover:shadow-[var(--shadow-card-hover)]">
      {/* Top visual banner: uploaded image OR refined category icon canvas */}
      <div className={`relative h-36 w-full overflow-hidden border-b border-sand/60 ${categoryMeta.surfaceClass}`}>
        {ingredient.imageDataUrl ? (
          <img
            src={ingredient.imageDataUrl}
            alt={ingredient.name}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-white/85 shadow-xs ring-1 ring-black/5">
              <NavIcon name={categoryMeta.icon} className="h-7 w-7" />
            </span>
          </div>
        )}

        <span
          className={[
            'absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold backdrop-blur-xs',
            categoryMeta.badgeClass,
          ].join(' ')}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${categoryMeta.dotClass}`} />
          {categoryMeta.label}
        </span>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-lg font-bold leading-snug text-ink line-clamp-2">
            {ingredient.name}
          </h3>
          <span className="shrink-0 rounded-lg bg-cream px-2.5 py-1 text-xs font-semibold text-ink border border-sand/70">
            {quantityLabel}
          </span>
        </div>

        {/* Expiry date section (neutral wording — never claims safety) */}
        <div className="mt-4 flex flex-col gap-1.5 text-xs">
          <div className="flex items-center gap-1.5 text-ink-muted">
            <CalendarIcon className="h-3.5 w-3.5 shrink-0 text-ink-subtle" />
            <span
              className={[
                'inline-flex items-center rounded-md px-2 py-0.5 font-medium',
                expiryInfo.badgeClass,
              ].join(' ')}
            >
              {expiryInfo.label}
            </span>
          </div>
          {expiryInfo.hint && (
            <p className="pl-5 text-[11px] text-ink-subtle">
              {expiryInfo.dateText && expiryInfo.status !== 'later'
                ? `${expiryInfo.dateText} · ${expiryInfo.hint}`
                : expiryInfo.hint}
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="mt-auto pt-4">
          <div className="flex items-center justify-end gap-1.5 border-t border-sand/60 pt-3">
            <button
              type="button"
              onClick={() => onEdit(ingredient)}
              aria-label={`Edit ${ingredient.name}`}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-ink-muted transition-colors hover:bg-sage-light hover:text-sage-dark cursor-pointer"
            >
              <EditIcon className="h-3.5 w-3.5" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => onDelete(ingredient)}
              aria-label={`Delete ${ingredient.name}`}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-ink-muted transition-colors hover:bg-danger-light hover:text-danger cursor-pointer"
            >
              <TrashIcon className="h-3.5 w-3.5" />
              <span>Delete</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}

export default IngredientCard
