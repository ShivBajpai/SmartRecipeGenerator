/**
 * Reusable Button component styled with the app's forest green, sage,
 * cream, and subtle terracotta/peach design tokens.
 */
const VARIANT_CLASSES = {
  primary:
    'bg-sage text-white shadow-sm hover:bg-sage-dark active:scale-[0.99] focus-visible:ring-sage/30',
  secondary:
    'bg-apricot text-white shadow-sm hover:bg-apricot-dark active:scale-[0.99] focus-visible:ring-apricot/30',
  danger:
    'bg-danger text-white shadow-sm hover:bg-danger-dark active:scale-[0.99] focus-visible:ring-danger/30',
  outline:
    'border border-sand bg-white text-ink shadow-xs hover:border-sand-strong hover:bg-cream-dark/70 active:scale-[0.99] focus-visible:ring-sage/25',
  ghost:
    'bg-transparent text-ink-muted hover:bg-cream-dark/80 hover:text-ink focus-visible:ring-sage/25',
}

const SIZE_CLASSES = {
  sm: 'px-3.5 py-2 text-sm rounded-xl gap-1.5',
  md: 'px-4.5 py-2.5 text-sm rounded-xl gap-2',
  lg: 'px-5.5 py-3 text-[15px] rounded-xl gap-2',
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
        'inline-flex items-center justify-center font-medium leading-none transition-all duration-150',
        'cursor-pointer select-none focus:outline-none focus-visible:ring-4',
        'disabled:cursor-not-allowed disabled:opacity-55 disabled:active:scale-100',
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
      {children}
    </button>
  )
}

export default Button
