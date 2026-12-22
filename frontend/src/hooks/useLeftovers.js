import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  createInitialSampleLeftovers,
  LEFTOVER_CATEGORIES,
  LEFTOVER_STORAGE_KEY,
} from '../utilities/leftoverConstants'
import {
  generateLeftoverId,
  getLeftoverStatusInfo,
  getTodayIso,
} from '../utilities/leftoverHelpers'

function loadLeftoversFromStorage() {
  try {
    const raw = window.localStorage.getItem(LEFTOVER_STORAGE_KEY)
    if (raw === null) {
      const seeded = createInitialSampleLeftovers()
      window.localStorage.setItem(LEFTOVER_STORAGE_KEY, JSON.stringify(seeded))
      return seeded
    }
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return createInitialSampleLeftovers()
  }
}

/**
 * Custom hook encapsulating leftover inventory state and temporary
 * localStorage persistence, mirroring useIngredients so swapping to a
 * Flask backend later only changes load/persist here.
 */
export function useLeftovers() {
  const [leftovers, setLeftovers] = useState(loadLeftoversFromStorage)
  const [storageError, setStorageError] = useState('')

  const persist = useCallback((nextList) => {
    try {
      window.localStorage.setItem(LEFTOVER_STORAGE_KEY, JSON.stringify(nextList))
      setStorageError('')
    } catch {
      setStorageError(
        'Browser storage is full. Changes are kept for this session; try removing large images.',
      )
    }
  }, [])

  useEffect(() => {
    function handleStorageChange(event) {
      if (event.key === LEFTOVER_STORAGE_KEY && event.newValue !== null) {
        try {
          const parsed = JSON.parse(event.newValue)
          if (Array.isArray(parsed)) setLeftovers(parsed)
        } catch {
          // Ignore malformed external updates
        }
      }
    }
    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [])

  const addLeftover = useCallback(
    (formValues) => {
      const now = new Date().toISOString()
      const newItem = {
        id: generateLeftoverId(),
        name: formValues.name.trim(),
        category: formValues.category,
        quantity: Number(formValues.quantity),
        unit: formValues.unit,
        dateStored: formValues.dateStored || getTodayIso(),
        useByDate: formValues.useByDate || '',
        notes: String(formValues.notes || '').trim(),
        imageDataUrl: formValues.imageDataUrl || null,
        imageName: formValues.imageName || null,
        createdAt: now,
        updatedAt: now,
      }

      setLeftovers((prev) => {
        const next = [newItem, ...prev]
        persist(next)
        return next
      })
      return newItem
    },
    [persist],
  )

  const updateLeftover = useCallback(
    (id, formValues) => {
      const now = new Date().toISOString()
      let updatedItem = null

      setLeftovers((prev) => {
        const next = prev.map((item) => {
          if (item.id !== id) return item
          updatedItem = {
            ...item,
            name: formValues.name.trim(),
            category: formValues.category,
            quantity: Number(formValues.quantity),
            unit: formValues.unit,
            dateStored: formValues.dateStored || item.dateStored || getTodayIso(),
            useByDate: formValues.useByDate || '',
            notes: String(formValues.notes || '').trim(),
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

  const deleteLeftover = useCallback(
    (id) => {
      setLeftovers((prev) => {
        const next = prev.filter((item) => item.id !== id)
        persist(next)
        return next
      })
    },
    [persist],
  )

  const categoryCounts = useMemo(() => {
    const counts = Object.fromEntries(LEFTOVER_CATEGORIES.map((c) => [c.id, 0]))
    for (const item of leftovers) {
      counts[item.category] = (counts[item.category] || 0) + 1
    }
    return counts
  }, [leftovers])

  const statusCounts = useMemo(() => {
    const counts = { fresh: 0, soon: 0, passed: 0 }
    for (const item of leftovers) {
      const info = getLeftoverStatusInfo(item)
      counts[info.status] = (counts[info.status] || 0) + 1
    }
    return counts
  }, [leftovers])

  return {
    leftovers,
    addLeftover,
    updateLeftover,
    deleteLeftover,
    categoryCounts,
    statusCounts,
    storageError,
  }
}
