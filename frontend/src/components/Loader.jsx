/**
 * Reusable loading indicator for pages, cards, and async actions.
 */
const SIZE_CLASSES = {
  sm: 'h-5 w-5 border-2',
  md: 'h-8 w-8 border-[3px]',
  lg: 'h-12 w-12 border-4',
}

const COLOR_CLASSES = {
  sage: 'border-sage-light border-t-sage',
  apricot: 'border-apricot-light border-t-apricot',
  white: 'border-white/30 border-t-white',
}

function Loader({
  size = 'md',
  color = 'sage',
  label = 'Loading...',
  fullScreen = false,
  className = '',
}) {
  const spinner = (
    <div
      role="status"
      aria-live="polite"
      className={['inline-flex flex-col items-center justify-center gap-3', className]
        .filter(Boolean)
        .join(' ')}
    >
      <span
        className={[
          'animate-spin rounded-full',
          SIZE_CLASSES[size] || SIZE_CLASSES.md,
          COLOR_CLASSES[color] || COLOR_CLASSES.sage,
        ].join(' ')}
        aria-hidden="true"
      />
      {label ? (
        <span className="text-sm font-medium text-ink-muted">{label}</span>
      ) : (
        <span className="sr-only">Loading</span>
      )}
    </div>
  )

  if (fullScreen) {
    return (
      <div className="flex min-h-[60vh] w-full items-center justify-center p-6">
        {spinner}
      </div>
    )
  }

  return spinner
}

export default Loader
