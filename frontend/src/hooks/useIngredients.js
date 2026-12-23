import { useCallback, useEffect, useMemo, useState } from 'react'
import { extractApiErrorMessage } from '../services/apiClient'
import {
  createIngredientApi,
  deleteIngredientApi,
  fetchIngredientsApi,
  isIngredientsApiConfigured,
  updateIngredientApi,
} from '../services/ingredientService'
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
 * Custom hook encapsulating ingredient inventory state.
 * - Uses the Flask + Firestore backend (/api/ingredients) when VITE_API_BASE_URL
 *   and VITE_DEV_USER_ID are configured.
 * - Otherwise uses localStorage cleanly for frontend development preview.
 */
export function useIngredients() {
  const apiEnabled = isIngredientsApiConfigured()

  const [ingredients, setIngredients] = useState(() =>
    apiEnabled ? [] : loadIngredientsFromStorage(),
  )
  const [isLoading, setIsLoading] = useState(apiEnabled)
  const [apiError, setApiError] = useState('')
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

  const refreshIngredients = useCallback(async () => {
    if (!apiEnabled) return
    setIsLoading(true)
    setApiError('')
    try {
      const remoteItems = await fetchIngredientsApi()
      setIngredients(remoteItems)
    } catch (error) {
      setApiError(extractApiErrorMessage(error, 'Could not load ingredients from the backend.'))
    } finally {
      setIsLoading(false)
    }
  }, [apiEnabled])

  // Initial fetch when connected to backend
  useEffect(() => {
    if (!apiEnabled) return undefined
    let cancelled = false

    async function load() {
      setIsLoading(true)
      setApiError('')
      try {
        const remoteItems = await fetchIngredientsApi()
        if (!cancelled) setIngredients(remoteItems)
      } catch (error) {
        if (!cancelled) {
          setApiError(
            extractApiErrorMessage(error, 'Could not load ingredients from the backend.'),
          )
        }
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [apiEnabled])

  // Keep Dashboard & Ingredients in sync across tabs (localStorage mode)
  useEffect(() => {
    if (apiEnabled) return undefined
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
  }, [apiEnabled])

  const addIngredient = useCallback(
    async (formValues) => {
      if (apiEnabled) {
        setApiError('')
        try {
          const created = await createIngredientApi(formValues)
          setIngredients((prev) => [created, ...prev])
          return created
        } catch (error) {
          const msg = extractApiErrorMessage(error, 'Failed to add ingredient.')
          setApiError(msg)
          throw new Error(msg)
        }
      }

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
    [apiEnabled, persist],
  )

  const updateIngredient = useCallback(
    async (id, formValues) => {
      if (apiEnabled) {
        setApiError('')
        try {
          const updated = await updateIngredientApi(id, formValues)
          setIngredients((prev) =>
            prev.map((item) => (item.id === id ? updated : item)),
          )
          return updated
        } catch (error) {
          const msg = extractApiErrorMessage(error, 'Failed to update ingredient.')
          setApiError(msg)
          throw new Error(msg)
        }
      }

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
    [apiEnabled, persist],
  )

  const deleteIngredient = useCallback(
    async (id) => {
      if (apiEnabled) {
        setApiError('')
        try {
          await deleteIngredientApi(id)
          setIngredients((prev) => prev.filter((item) => item.id !== id))
          return true
        } catch (error) {
          const msg = extractApiErrorMessage(error, 'Failed to delete ingredient.')
          setApiError(msg)
          throw new Error(msg)
        }
      }

      setIngredients((prev) => {
        const next = prev.filter((item) => item.id !== id)
        persist(next)
        return next
      })
      return true
    },
    [apiEnabled, persist],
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
    isLoading,
    apiError,
    dataSource: apiEnabled ? 'api' : 'local',
    refreshIngredients,
    addIngredient,
    updateIngredient,
    deleteIngredient,
    categoryCounts,
    soonExpiringCount,
    storageError,
  }
}
