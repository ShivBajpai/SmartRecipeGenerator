import { useEffect, useState } from 'react'
import { fetchIngredientImageByName } from '../services/ingredientImageService'
import { getCategoryMeta } from '../utilities/ingredientHelpers'
import { NavIcon } from './Icons'

/**
 * Displays an ingredient photograph with clean Powder Blue × White × Navy fallback:
 *  1. User-uploaded photo (`imageDataUrl`) -> object-cover
 *  2. Stored/matched URL (`imageUrl`) -> object-contain on soft studio surface
 *  3. Optional live lookup via TheMealDB when `autoFetch` is true
 *  4. Clean category-specific icon placeholder (never random photos)
 */
function IngredientThumbnail({
  name,
  category,
  imageDataUrl = null,
  imageUrl = null,
  autoFetch = true,
  className = 'h-36 w-full',
  imgClassName = '',
  iconSizeClass = 'h-7 w-7',
}) {
  const categoryMeta = getCategoryMeta(category)
  const trimmedName = String(name || '').trim()
  const lookupKey = `${trimmedName.toLowerCase()}|${category || ''}`
  const shouldFetch = Boolean(!imageDataUrl && !imageUrl && autoFetch && trimmedName.length >= 2)

  // Track resolved result keyed to lookupKey so no synchronous setState reset is needed
  const [lookupState, setLookupState] = useState({ key: '', url: null })
  const [failedSrc, setFailedSrc] = useState(null)

  useEffect(() => {
    if (!shouldFetch) return undefined

    let cancelled = false
    fetchIngredientImageByName(trimmedName, category).then((match) => {
      if (!cancelled) {
        setLookupState({ key: lookupKey, url: match?.imageUrl || null })
      }
    })

    return () => {
      cancelled = true
    }
  }, [shouldFetch, lookupKey, trimmedName, category])

  const resolvedUrl = shouldFetch && lookupState.key === lookupKey ? lookupState.url : null
  const isLoading = shouldFetch && lookupState.key !== lookupKey
  const activeSrc = imageDataUrl || imageUrl || resolvedUrl
  const isUpload = Boolean(imageDataUrl)
  const showImage = Boolean(activeSrc && activeSrc !== failedSrc)

  return (
    <div
      className={[
        'relative overflow-hidden',
        showImage && !isUpload ? 'bg-soft-blue' : categoryMeta.surfaceClass,
        className,
      ].join(' ')}
    >
      {showImage ? (
        <img
          src={activeSrc}
          alt={name || 'Ingredient'}
          loading="lazy"
          onError={() => setFailedSrc(activeSrc)}
          className={[
            'h-full w-full transition-transform duration-300',
            isUpload ? 'object-cover' : 'object-contain p-2.5',
            imgClassName,
          ].join(' ')}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          {isLoading ? (
            <div
              className="h-12 w-12 animate-pulse rounded-2xl bg-sage-light/80"
              aria-label="Finding ingredient photo"
            />
          ) : (
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-sand bg-white/90 text-ink shadow-xs">
              <NavIcon name={categoryMeta.icon} className={iconSizeClass} />
            </span>
          )}
        </div>
      )}
    </div>
  )
}

export default IngredientThumbnail
