import { useCallback, useEffect, useState } from 'react'

export const RECENT_RECIPES_STORAGE_KEY = 'srg_recent_recipes_v1'
const MAX_RECENT_RECIPES = 6

function loadRecentRecipes() {
  try {
    const raw = window.localStorage.getItem(RECENT_RECIPES_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

/**
 * Tracks recently viewed recipes in localStorage so the Dashboard can surface
 * quick links back to dishes the user explored.
 */
export function useRecentRecipes() {
  const [recentRecipes, setRecentRecipes] = useState(loadRecentRecipes)

  useEffect(() => {
    function handleStorageChange(event) {
      if (event.key === RECENT_RECIPES_STORAGE_KEY) {
        try {
          const parsed = event.newValue ? JSON.parse(event.newValue) : []
          if (Array.isArray(parsed)) setRecentRecipes(parsed)
        } catch {
          // Ignore malformed external updates
        }
      }
    }
    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [])

  const recordViewedRecipe = useCallback((recipe) => {
    if (!recipe || !recipe.id) return
    const entry = {
      id: recipe.id,
      title: recipe.title,
      cuisine: recipe.cuisine,
      dietary: recipe.dietary,
      difficulty: recipe.difficulty,
      prepTimeMinutes: recipe.prepTimeMinutes,
      cookTimeMinutes: recipe.cookTimeMinutes,
      image: recipe.image,
      source: recipe.source || 'demo',
      viewedAt: new Date().toISOString(),
    }

    setRecentRecipes((prev) => {
      const next = [entry, ...prev.filter((item) => item.id !== recipe.id)].slice(
        0,
        MAX_RECENT_RECIPES,
      )
      try {
        window.localStorage.setItem(RECENT_RECIPES_STORAGE_KEY, JSON.stringify(next))
      } catch {
        // Ignore quota errors gracefully
      }
      return next
    })
  }, [])

  return { recentRecipes, recordViewedRecipe }
}
