import { useCallback, useEffect, useMemo, useState } from 'react'
import { extractApiErrorMessage } from '../services/apiClient'
import {
  createLeftoverApi,
  deleteLeftoverApi,
  fetchLeftoversApi,
  isLeftoversApiConfigured,
  updateLeftoverApi,
} from '../services/leftoverService'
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
 * Custom hook encapsulating leftover inventory state.
 * Uses the Flask + Firestore backend (/api/leftovers) when VITE_API_BASE_URL
 * and auth/X-User-ID are configured; otherwise uses localStorage cleanly.
 */
export function useLeftovers() {
  const apiEnabled = isLeftoversApiConfigured()

  const [leftovers, setLeftovers] = useState(() =>
    apiEnabled ? [] : loadLeftoversFromStorage(),
  )
  const [isLoading, setIsLoading] = useState(apiEnabled)
  const [apiError, setApiError] = useState('')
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

  const refreshLeftovers = useCallback(async () => {
    if (!apiEnabled) return
    setIsLoading(true)
    setApiError('')
    try {
      const { items } = await fetchLeftoversApi()
      setLeftovers(items)
    } catch (error) {
      setApiError(
        extractApiErrorMessage(error, 'Could not load leftovers from the backend.'),
      )
    } finally {
      setIsLoading(false)
    }
  }, [apiEnabled])

  useEffect(() => {
    if (!apiEnabled) return undefined
    let cancelled = false
    async function load() {
      setIsLoading(true)
      setApiError('')
      try {
        const { items } = await fetchLeftoversApi()
        if (!cancelled) setLeftovers(items)
      } catch (error) {
        if (!cancelled) {
          setApiError(
            extractApiErrorMessage(error, 'Could not load leftovers from the backend.'),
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

  useEffect(() => {
    if (apiEnabled) return undefined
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
  }, [apiEnabled])

  const addLeftover = useCallback(
    async (formValues) => {
      if (apiEnabled) {
        setApiError('')
        try {
          const created = await createLeftoverApi(formValues)
          setLeftovers((prev) => [created, ...prev])
          return created
        } catch (error) {
          const msg = extractApiErrorMessage(error, 'Failed to add leftover item.')
          setApiError(msg)
          throw new Error(msg)
        }
      }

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
    [apiEnabled, persist],
  )

  const updateLeftover = useCallback(
    async (id, formValues) => {
      if (apiEnabled) {
        setApiError('')
        try {
          const updated = await updateLeftoverApi(id, formValues)
          setLeftovers((prev) =>
            prev.map((item) => (item.id === id ? updated : item)),
          )
          return updated
        } catch (error) {
          const msg = extractApiErrorMessage(error, 'Failed to update leftover item.')
          setApiError(msg)
          throw new Error(msg)
        }
      }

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
    [apiEnabled, persist],
  )

  const deleteLeftover = useCallback(
    async (id) => {
      if (apiEnabled) {
        setApiError('')
        try {
          await deleteLeftoverApi(id)
          setLeftovers((prev) => prev.filter((item) => item.id !== id))
          return true
        } catch (error) {
          const msg = extractApiErrorMessage(error, 'Failed to delete leftover item.')
          setApiError(msg)
          throw new Error(msg)
        }
      }

      setLeftovers((prev) => {
        const next = prev.filter((item) => item.id !== id)
        persist(next)
        return next
      })
      return true
    },
    [apiEnabled, persist],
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
    isLoading,
    apiError,
    dataSource: apiEnabled ? 'api' : 'local',
    refreshLeftovers,
    addLeftover,
    updateLeftover,
    deleteLeftover,
    categoryCounts,
    statusCounts,
    storageError,
  }
}
