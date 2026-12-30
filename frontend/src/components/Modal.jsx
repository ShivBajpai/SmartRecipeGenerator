import { useEffect } from 'react'
import { CloseIcon } from './Icons'

const MAX_WIDTH_CLASSES = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-xl',
}

/**
 * Reusable accessible modal dialog with Escape-to-close, backdrop click,
 * body scroll locking, and mobile-safe vertical scrolling.
 */
function Modal({
  isOpen,
  onClose,
  title,
  subtitle = '',
  size = 'md',
  children,
}) {
  useEffect(() => {
    if (!isOpen) return undefined

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-ink/40 backdrop-blur-[2px] transition-opacity"
        aria-hidden="true"
      />

      {/* Dialog panel */}
      <div
        className={[
          'relative z-10 flex max-h-[92vh] w-full flex-col overflow-hidden',
          'rounded-t-3xl border border-sand bg-white shadow-[var(--shadow-modal)] sm:rounded-3xl',
          MAX_WIDTH_CLASSES[size] || MAX_WIDTH_CLASSES.md,
        ].join(' ')}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-sand/80 px-5 py-4 sm:px-6 sm:py-5">
          <div className="min-w-0">
            <h2 id="modal-title" className="text-xl font-bold text-ink sm:text-2xl">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1 text-sm text-ink-muted">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sand bg-cream/70 text-ink-muted transition-colors hover:bg-cream-dark hover:text-ink cursor-pointer"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
      </div>
    </div>
  )
}

export default Modal
