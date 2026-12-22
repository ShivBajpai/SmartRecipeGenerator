import { useState } from 'react'
import { UtensilsIcon } from './Icons'

const CUISINE_FALLBACK_STYLES = {
  Indian: 'from-[#f4e4d2] via-[#e8d5be] to-[#d9e7dc] text-[#7a4b22]',
  Italian: 'from-[#f6e3da] via-[#f1ece2] to-[#dfe9e0] text-[#8c3f26]',
  Chinese: 'from-[#efe8d8] via-[#e7dfcc] to-[#d9e5dc] text-[#6d4f1e]',
  Mexican: 'from-[#f8e1d4] via-[#f3e6cf] to-[#dce8db] text-[#944123]',
  Continental: 'from-[#e9efe8] via-[#f1ece2] to-[#f4e5da] text-[#355440]',
}

/**
 * Displays recipe photography with graceful fade-in and a warm editorial
 * botanical fallback if the image is missing or fails to load.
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
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-white/80 shadow-xs ring-1 ring-black/5">
          <UtensilsIcon className="h-7 w-7" />
        </span>
        <span className="mt-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] opacity-80">
          {cuisine}
        </span>
      </div>
    )
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-cream-dark">
      {!isLoaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 animate-shimmer"
        />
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
