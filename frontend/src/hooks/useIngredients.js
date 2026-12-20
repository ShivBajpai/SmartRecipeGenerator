import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  createInitialSampleIngredients,
  INGREDIENT_CATEGORIES,
  INGREDIENT_STORAGE_KEY,
} from '../utilities/ingredientConstants'
import { countSoonExpiring, generateIngredientId } from '../utilities/ingredientHelpers'

function loadIngredientsFromStorage() {
  try {
    const raw = window.localStorage.getItem(INGREDIENT_STORAGE_KEY)
    if (raw === null) {
      const seeded = createInitialSampleIngredients()
      window.localStorage.setItem(INGREDIENT_STORAGE_KEY, JSON.stringify(seeded))
      return seeded
    }

    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return createInitialSampleIngredients()
  }
}

/**
 * Custom hook encapsulating ingredient inventory state and temporary
 * localStorage persistence. Replace saveIngredients / loadIngredientsFromStorage
 * with apiClient calls once the Flask backend endpoints are ready.
 */
export function useIngredients() {
  const [ingredients, setIngredients] = useState(loadIngredientsFromStorage)
  const [storageError, setStorageError] = useState('')

  const persist = useCallback((nextList) => {
    try {
      window.localStorage.setItem(INGREDIENT_STORAGE_KEY, JSON.stringify(nextList))
      setStorageError('')
    } catch {
      setStorageError(
        'Browser storage is full. Changes are kept for this session; try removing large images.',
      )
    }
  }, [])

  // Keep Dashboard & Ingredients in sync across tabs
  useEffect(() => {
    function handleStorageChange(event) {
      if (event.key === INGREDIENT_STORAGE_KEY && event.newValue !== null) {
        try {
          const parsed = JSON.parse(event.newValue)
          if (Array.isArray(parsed)) setIngredients(parsed)
        } catch {
          // Ignore malformed external updates
        }
      }
    }

    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [])

  const addIngredient = useCallback(
    (formValues) => {
      const now = new Date().toISOString()
      const newItem = {
        id: generateIngredientId(),
        name: formValues.name.trim(),
        category: formValues.category,
        quantity: Number(formValues.quantity),
        unit: formValues.unit,
        expiryDate: formValues.expiryDate || '',
        imageDataUrl: formValues.imageDataUrl || null,
        imageName: formValues.imageName || null,
        createdAt: now,
        updatedAt: now,
      }

      setIngredients((prev) => {
        const next = [newItem, ...prev]
        persist(next)
        return next
      })
      return newItem
    },
    [persist],
  )

  const updateIngredient = useCallback(
    (id, formValues) => {
      const now = new Date().toISOString()
      let updatedItem = null

      setIngredients((prev) => {
        const next = prev.map((item) => {
          if (item.id !== id) return item
          updatedItem = {
            ...item,
            name: formValues.name.trim(),
            category: formValues.category,
            quantity: Number(formValues.quantity),
            unit: formValues.unit,
            expiryDate: formValues.expiryDate || '',
            imageDataUrl: formValues.imageDataUrl ?? null,
            imageName: formValues.imageName ?? null,
            updatedAt: now,
          }
          return updatedItem
        })
        persist(next)
        return next
      })

      return updatedItem
    },
    [persist],
  )

  const deleteIngredient = useCallback(
    (id) => {
      setIngredients((prev) => {
        const next = prev.filter((item) => item.id !== id)
        persist(next)
        return next
      })
    },
    [persist],
  )

  const categoryCounts = useMemo(() => {
    const counts = Object.fromEntries(INGREDIENT_CATEGORIES.map((c) => [c.id, 0]))
    for (const item of ingredients) {
      counts[item.category] = (counts[item.category] || 0) + 1
    }
    return counts
  }, [ingredients])

  const soonExpiringCount = useMemo(
    () => countSoonExpiring(ingredients, 3),
    [ingredients],
  )

  return {
    ingredients,
    addIngredient,
    updateIngredient,
    deleteIngredient,
    categoryCounts,
    soonExpiringCount,
    storageError,
  }
}
