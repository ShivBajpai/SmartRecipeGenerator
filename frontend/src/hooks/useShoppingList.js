import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  SHOPPING_CATEGORIES,
  SHOPPING_STORAGE_KEY,
} from '../utilities/shoppingConstants'
import {
  combineCompatibleQuantities,
  compareIngredientWithInventory,
  generateShoppingItemId,
  inferShoppingCategory,
  normalizeItemName,
  normalizeUnit,
} from '../utilities/shoppingHelpers'

function loadShoppingList() {
  try {
    const raw = window.localStorage.getItem(SHOPPING_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveShoppingList(list) {
  try {
    window.localStorage.setItem(SHOPPING_STORAGE_KEY, JSON.stringify(list))
  } catch {
    // Ignore storage quota errors gracefully
  }
}

/**
 * Shared Smart Shopping List state persisted in localStorage (`srg_shopping_list_v1`)
 * and synced across browser tabs. Swap load/save with apiClient calls once the
 * Flask shopping-list backend endpoints are available.
 */
export function useShoppingList() {
  const [items, setItems] = useState(loadShoppingList)

  const commit = useCallback((updater) => {
    setItems((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater
      saveShoppingList(next)
      return next
    })
  }, [])

  useEffect(() => {
    function handleStorageChange(event) {
      if (event.key === SHOPPING_STORAGE_KEY) {
        try {
          const parsed = event.newValue ? JSON.parse(event.newValue) : []
          if (Array.isArray(parsed)) setItems(parsed)
        } catch {
          // Ignore malformed external updates
        }
      }
    }
    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [])

  const addItem = useCallback(
    (formValues) => {
      const now = new Date().toISOString()
      const priceVal =
        formValues.estimatedPrice !== '' &&
        formValues.estimatedPrice !== null &&
        formValues.estimatedPrice !== undefined
          ? Number(formValues.estimatedPrice)
          : null

      const newItem = {
        id: generateShoppingItemId(),
        name: formValues.name.trim(),
        category: formValues.category || 'Others',
        quantity: Number(formValues.quantity),
        unit: normalizeUnit(formValues.unit),
        notes: String(formValues.notes || '').trim(),
        estimatedPrice: Number.isFinite(priceVal) && priceVal >= 0 ? priceVal : null,
        purchased: false,
        sources: Array.isArray(formValues.sources) ? formValues.sources : [],
        createdAt: now,
        updatedAt: now,
      }

      commit((prev) => [newItem, ...prev])
      return newItem
    },
    [commit],
  )

  const updateItem = useCallback(
    (id, formValues) => {
      const now = new Date().toISOString()
      const priceVal =
        formValues.estimatedPrice !== '' &&
        formValues.estimatedPrice !== null &&
        formValues.estimatedPrice !== undefined
          ? Number(formValues.estimatedPrice)
          : null

      commit((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item
          return {
            ...item,
            name: formValues.name.trim(),
            category: formValues.category || item.category,
            quantity: Number(formValues.quantity),
            unit: normalizeUnit(formValues.unit),
            notes: String(formValues.notes || '').trim(),
            estimatedPrice:
              Number.isFinite(priceVal) && priceVal >= 0 ? priceVal : null,
            updatedAt: now,
          }
        }),
      )
    },
    [commit],
  )

  const deleteItem = useCallback(
    (id) => {
      commit((prev) => prev.filter((item) => item.id !== id))
    },
    [commit],
  )

  const togglePurchased = useCallback(
    (id) => {
      const now = new Date().toISOString()
      commit((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, purchased: !item.purchased, updatedAt: now }
            : item,
        ),
      )
    },
    [commit],
  )

  const markAllPurchased = useCallback(() => {
    const now = new Date().toISOString()
    commit((prev) =>
      prev.map((item) =>
        item.purchased ? item : { ...item, purchased: true, updatedAt: now },
      ),
    )
  }, [commit])

  const clearPurchased = useCallback(() => {
    commit((prev) => prev.filter((item) => !item.purchased))
  }, [commit])

  const clearAll = useCallback(() => {
    commit([])
  }, [commit])

  /**
   * Smartly add missing ingredients from a recipe:
   * - Checks My Ingredients for sufficient stock (skipping when units match & suffice).
   * - Combines quantities with existing pending list items only when units are compatible.
   * - Keeps entries separate and editable if units cannot be safely merged.
   * - Tracks contributing recipe names in `sources`.
   */
  const addMissingIngredients = useCallback(
    (candidates, recipeTitle, pantryItems = []) => {
      const now = new Date().toISOString()
      const next = [...items]
      let addedCount = 0
      let mergedCount = 0
      let skippedSufficientCount = 0
      let skippedDuplicateCount = 0

      for (const raw of candidates) {
        const name = String(raw?.name || '').trim()
        if (!name) continue

        const qty = Number(raw.scaledQuantity ?? raw.quantity) || 1
        const unit = normalizeUnit(raw.unit || 'pieces')

        const check = compareIngredientWithInventory(name, qty, unit, pantryItems)
        if (check.status === 'sufficient') {
          skippedSufficientCount += 1
          continue
        }

        const neededQty = check.quantityToBuy
        const neededUnit = check.unitToBuy
        const normName = normalizeItemName(name)

        // Find existing pending entry with matching name & compatible unit
        const compatibleIdx = next.findIndex((existing) => {
          if (existing.purchased) return false
          if (normalizeItemName(existing.name) !== normName) return false
          return combineCompatibleQuantities(
            existing.quantity,
            existing.unit,
            neededQty,
            neededUnit,
          ).merged
        })

        if (compatibleIdx >= 0) {
          const existing = next[compatibleIdx]
          const existingSources = Array.isArray(existing.sources)
            ? existing.sources
            : []
          // Avoid double-adding from the exact same recipe
          if (recipeTitle && existingSources.includes(recipeTitle)) {
            skippedDuplicateCount += 1
            continue
          }

          const combined = combineCompatibleQuantities(
            existing.quantity,
            existing.unit,
            neededQty,
            neededUnit,
          )

          next[compatibleIdx] = {
            ...existing,
            quantity: combined.quantity,
            unit: combined.unit,
            sources: recipeTitle
              ? [...existingSources, recipeTitle]
              : existingSources,
            notes: existing.notes || check.note || '',
            updatedAt: now,
          }
          mergedCount += 1
          continue
        }

        // Check exact duplicate with same recipe even when unit differed
        const sameRecipeDiffUnitIdx = next.findIndex(
          (existing) =>
            !existing.purchased &&
            normalizeItemName(existing.name) === normName &&
            recipeTitle &&
            (existing.sources || []).includes(recipeTitle),
        )
        if (sameRecipeDiffUnitIdx >= 0) {
          skippedDuplicateCount += 1
          continue
        }

        next.unshift({
          id: generateShoppingItemId(),
          name,
          category: raw.category || inferShoppingCategory(name),
          quantity: neededQty,
          unit: neededUnit,
          notes: check.note || '',
          estimatedPrice: null,
          purchased: false,
          sources: recipeTitle ? [recipeTitle] : [],
          createdAt: now,
          updatedAt: now,
        })
        addedCount += 1
      }

      if (addedCount > 0 || mergedCount > 0) {
        commit(next)
      }

      return {
        addedCount,
        mergedCount,
        skippedSufficientCount,
        skippedDuplicateCount,
      }
    },
    [items, commit],
  )

  const categoryCounts = useMemo(() => {
    const counts = Object.fromEntries(SHOPPING_CATEGORIES.map((c) => [c.id, 0]))
    for (const item of items) {
      counts[item.category] = (counts[item.category] || 0) + 1
    }
    return counts
  }, [items])

  const pendingCount = useMemo(
    () => items.filter((item) => !item.purchased).length,
    [items],
  )

  const purchasedCount = useMemo(
    () => items.filter((item) => item.purchased).length,
    [items],
  )

  const estimatedTotalCost = useMemo(() => {
    const priced = items.filter(
      (item) => typeof item.estimatedPrice === 'number' && Number.isFinite(item.estimatedPrice),
    )
    if (priced.length === 0) return null
    return Number(
      priced.reduce((sum, item) => sum + item.estimatedPrice, 0).toFixed(2),
    )
  }, [items])

  return {
    items,
    addItem,
    updateItem,
    deleteItem,
    togglePurchased,
    addMissingIngredients,
    markAllPurchased,
    clearPurchased,
    clearAll,
    categoryCounts,
    pendingCount,
    purchasedCount,
    estimatedTotalCost,
  }
}
