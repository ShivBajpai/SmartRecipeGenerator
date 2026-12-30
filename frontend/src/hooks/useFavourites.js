import { useCallback, useEffect, useMemo, useState } from 'react'

export const FAVOURITES_STORAGE_KEY = 'srg_favourite_recipes_v1'

function loadFavourites() {
  try {
    const raw = window.localStorage.getItem(FAVOURITES_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

/**
 * Persists bookmarked favourite recipes in localStorage (synced across tabs).
 * Swap load/persist with apiClient calls once the backend favourites API is ready.
 */
export function useFavourites() {
  const [favourites, setFavourites] = useState(loadFavourites)

  const persist = useCallback((nextList) => {
    try {
      window.localStorage.setItem(FAVOURITES_STORAGE_KEY, JSON.stringify(nextList))
    } catch {
      // Ignore quota errors gracefully; session state still updates
    }
  }, [])

  useEffect(() => {
    function handleStorageChange(event) {
      if (event.key === FAVOURITES_STORAGE_KEY) {
        try {
          const parsed = event.newValue ? JSON.parse(event.newValue) : []
          if (Array.isArray(parsed)) setFavourites(parsed)
        } catch {
          // Ignore malformed external updates
        }
      }
    }
    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [])

  const favouriteIds = useMemo(
    () => new Set(favourites.map((item) => item.id)),
    [favourites],
  )

  const isFavourite = useCallback(
    (recipeId) => favouriteIds.has(recipeId),
    [favouriteIds],
  )

  const toggleFavourite = useCallback(
    (recipe) => {
      if (!recipe || !recipe.id) return false
      let added = false
      setFavourites((prev) => {
        const exists = prev.some((item) => item.id === recipe.id)
        const next = exists
          ? prev.filter((item) => item.id !== recipe.id)
          : [{ ...recipe, savedAt: new Date().toISOString() }, ...prev]
        added = !exists
        persist(next)
        return next
      })
      return added
    },
    [persist],
  )

  const removeFavourite = useCallback(
    (recipeId) => {
      setFavourites((prev) => {
        const next = prev.filter((item) => item.id !== recipeId)
        persist(next)
        return next
      })
    },
    [persist],
  )

  return {
    favourites,
    favouriteIds,
    isFavourite,
    toggleFavourite,
    removeFavourite,
  }
}
