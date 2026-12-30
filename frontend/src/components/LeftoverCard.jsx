import {
  formatDisplayDate,
  formatQuantity,
  getLeftoverCategoryMeta,
  getLeftoverStatusInfo,
} from '../utilities/leftoverHelpers'
import { CalendarIcon, EditIcon, NavIcon, TrashIcon } from './Icons'

/**
 * Editorial leftover food card showing image (or category banner),
 * honest date-based status badge (Freshly Added / Use Soon / Date Passed),
 * quantity, stored date, optional use-by date, notes, and Edit/Delete actions.
 */
function LeftoverCard({ leftover, onEdit, onDelete }) {
  const categoryMeta = getLeftoverCategoryMeta(leftover.category)
  const statusInfo = getLeftoverStatusInfo(leftover)
  const quantityLabel = formatQuantity(leftover.quantity, leftover.unit)

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-sand bg-white shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:border-sand-strong hover:shadow-[var(--shadow-card-hover)]">
      {/* Top visual banner */}
      <div
        className={`relative h-36 w-full overflow-hidden border-b border-sand/60 ${categoryMeta.surfaceClass}`}
      >
        {leftover.imageDataUrl ? (
          <img
            src={leftover.imageDataUrl}
            alt={leftover.name}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-white/85 shadow-xs ring-1 ring-black/5">
              <NavIcon name={categoryMeta.icon} className="h-7 w-7" />
            </span>
          </div>
        )}

        {/* Status badge (top-right) */}
        <span
          className={[
            'absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold shadow-xs backdrop-blur-xs',
            statusInfo.badgeClass,
          ].join(' ')}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${statusInfo.dotClass}`} />
          {statusInfo.label}
        </span>

        {/* Category badge (top-left) */}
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
            {leftover.name}
          </h3>
          <span className="shrink-0 rounded-lg border border-sand/70 bg-cream px-2.5 py-1 text-xs font-semibold text-ink">
            {quantityLabel}
          </span>
        </div>

        {/* Date metadata */}
        <div className="mt-3.5 space-y-1.5 text-xs text-ink-muted">
          <div className="flex items-center gap-1.5">
            <CalendarIcon className="h-3.5 w-3.5 shrink-0 text-ink-subtle" />
            <span>
              <span className="font-medium text-ink">Stored:</span>{' '}
              {formatDisplayDate(leftover.dateStored) || 'Not specified'}
            </span>
          </div>

          {leftover.useByDate ? (
            <div className="flex items-center gap-1.5">
              <CalendarIcon className="h-3.5 w-3.5 shrink-0 text-apricot" />
              <span>
                <span className="font-medium text-ink">Use-by entered:</span>{' '}
                {formatDisplayDate(leftover.useByDate)}
              </span>
            </div>
          ) : (
            <p className="pl-5 text-[11px] text-ink-subtle">No use-by date entered</p>
          )}

          <p className="pl-5 text-[11px] font-medium text-ink-subtle">
            {statusInfo.detail} · Check condition before use
          </p>
        </div>

        {/* Optional notes */}
        {leftover.notes && (
          <p className="mt-3 rounded-xl border border-sand/60 bg-cream/55 px-3 py-2 text-xs leading-relaxed text-ink-muted line-clamp-2">
            {leftover.notes}
          </p>
        )}

        {/* Actions */}
        <div className="mt-auto pt-4">
          <div className="flex items-center justify-end gap-1.5 border-t border-sand/60 pt-3">
            <button
              type="button"
              onClick={() => onEdit(leftover)}
              aria-label={`Edit ${leftover.name}`}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-ink-muted transition-colors hover:bg-sage-light hover:text-sage-dark cursor-pointer"
            >
              <EditIcon className="h-3.5 w-3.5" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => onDelete(leftover)}
              aria-label={`Delete ${leftover.name}`}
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

export default LeftoverCard
