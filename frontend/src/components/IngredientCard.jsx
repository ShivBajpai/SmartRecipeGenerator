import {
  formatQuantity,
  getCategoryMeta,
  getExpiryInfo,
} from '../utilities/ingredientHelpers'
import { CalendarIcon, EditIcon, TrashIcon } from './Icons'
import IngredientThumbnail from './IngredientThumbnail'

/**
 * Reusable ingredient card displaying uploaded photo, auto-matched isolated
 * ingredient photograph, or category placeholder with quantity, expiry, and actions.
 */
function IngredientCard({ ingredient, onEdit, onDelete }) {
  const categoryMeta = getCategoryMeta(ingredient.category)
  const expiryInfo = getExpiryInfo(ingredient.expiryDate)
  const quantityLabel = formatQuantity(ingredient.quantity, ingredient.unit)

  const sourceBadge =
    ingredient.imageDataUrl || ingredient.imageSource === 'upload'
      ? 'Uploaded'
      : ingredient.imageSource === 'ai-scan'
        ? 'AI Scanned'
        : null

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-sand bg-white shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:border-sand-strong hover:shadow-[var(--shadow-card-hover)]">
      {/* Top visual banner: uploaded image, auto-matched ingredient photo, or category placeholder */}
      <div className="relative border-b border-sand/60">
        <IngredientThumbnail
          name={ingredient.name}
          category={ingredient.category}
          imageDataUrl={ingredient.imageDataUrl}
          imageUrl={ingredient.imageUrl}
          autoFetch
          className="h-40 w-full"
          imgClassName="group-hover:scale-[1.04]"
        />

        <span
          className={[
            'absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold backdrop-blur-xs',
            categoryMeta.badgeClass,
          ].join(' ')}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${categoryMeta.dotClass}`} />
          {categoryMeta.label}
        </span>

        {sourceBadge && (
          <span className="absolute top-3 right-3 rounded-full border border-sand bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-ink backdrop-blur-xs">
            {sourceBadge}
          </span>
        )}
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-lg font-bold leading-snug text-ink line-clamp-2">
            {ingredient.name}
          </h3>
          <span className="shrink-0 rounded-lg border border-sand bg-soft-blue px-2.5 py-1 text-xs font-semibold text-ink">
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
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-ink-muted transition-colors hover:bg-sage-light hover:text-ink cursor-pointer"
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
