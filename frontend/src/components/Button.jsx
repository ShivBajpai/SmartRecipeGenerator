/**
 * Reusable Button component styled with the app's sage green, cream,
 * and soft orange design palette.
 */
const VARIANT_CLASSES = {
  primary:
    'bg-sage text-white hover:bg-sage-dark focus-visible:ring-sage/40 shadow-sm',
  secondary:
    'bg-apricot text-white hover:bg-apricot-dark focus-visible:ring-apricot/40 shadow-sm',
  outline:
    'border border-sand bg-white text-ink hover:bg-cream-dark focus-visible:ring-sage/30',
  ghost:
    'bg-transparent text-ink-muted hover:bg-cream-dark hover:text-ink focus-visible:ring-sage/30',
}

const SIZE_CLASSES = {
  sm: 'px-3.5 py-2 text-sm rounded-xl gap-1.5',
  md: 'px-5 py-2.5 text-sm sm:text-base rounded-xl gap-2',
  lg: 'px-6 py-3 text-base rounded-2xl gap-2.5',
}

function Button({
  children,
  type = 'button',
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled = false,
  fullWidth = false,
  className = '',
  ...props
}) {
  const isDisabled = disabled || isLoading

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={[
        'inline-flex items-center justify-center font-medium transition-colors duration-150',
        'cursor-pointer focus:outline-none focus-visible:ring-4',
        'disabled:cursor-not-allowed disabled:opacity-60',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {isLoading && (
        <span
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden="true"
        />
      )}
      <span>{children}</span>
    </button>
  )
}

export default Button
