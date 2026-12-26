import { useState } from 'react'
import { UtensilsIcon } from './Icons'

const CUISINE_FALLBACK_STYLES = {
  Indian: 'from-[#dceaf5] via-[#edf4fa] to-[#c7dcef] text-[#172f50]',
  Italian: 'from-[#edf4fa] via-[#dceaf5] to-[#d0e2f1] text-[#172f50]',
  Chinese: 'from-[#d7e6f3] via-[#f3f7fb] to-[#cfe1f0] text-[#10243d]',
  Mexican: 'from-[#e5f0f9] via-[#d9e8f5] to-[#c5daee] text-[#172f50]',
  Continental: 'from-[#edf4fa] via-[#f3f7fb] to-[#dceaf5] text-[#172f50]',
}

/**
 * Editorial recipe image with smooth load fade and crisp Powder Blue × Navy fallback.
 */
function RecipeImage({ src, alt, cuisine = 'Continental', className = '' }) {
  const [hasError, setHasError] = useState(false)
  const [isLoaded, setIsLoaded] = useState(false)

  const fallbackClass =
    CUISINE_FALLBACK_STYLES[cuisine] || CUISINE_FALLBACK_STYLES.Continental

  if (!src || hasError) {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center bg-gradient-to-br ${fallbackClass} ${className}`}
        role="img"
        aria-label={alt}
      >
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-white/85 shadow-xs ring-1 ring-[#172f50]/10">
          <UtensilsIcon className="h-7 w-7 text-[#172f50]" />
        </span>
        <span className="mt-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#172f50]/80">
          {cuisine}
        </span>
      </div>
    )
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-cream-dark">
      {!isLoaded && (
        <div aria-hidden="true" className="absolute inset-0 animate-shimmer" />
      )}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onLoad={() => setIsLoaded(true)}
        onError={() => setHasError(true)}
        className={[
          'h-full w-full object-cover transition-all duration-500',
          isLoaded ? 'opacity-100' : 'opacity-0',
          className,
        ].join(' ')}
      />
    </div>
  )
}

export default RecipeImage
