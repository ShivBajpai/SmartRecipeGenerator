import { useCallback, useEffect, useMemo, useState } from 'react'

export const COOKING_SESSIONS_STORAGE_KEY = 'srg_cooking_sessions_v1'
const MAX_SESSIONS = 25

function loadSessions() {
  try {
    const raw = window.localStorage.getItem(COOKING_SESSIONS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveSessions(sessions) {
  try {
    window.localStorage.setItem(
      COOKING_SESSIONS_STORAGE_KEY,
      JSON.stringify(sessions.slice(0, MAX_SESSIONS)),
    )
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function toRecipeSnapshot(recipe) {
  return {
    id: recipe.id,
    title: recipe.title,
    description: recipe.description || '',
    cuisine: recipe.cuisine || 'Continental',
    dietary: recipe.dietary || 'Vegetarian',
    difficulty: recipe.difficulty || 'Easy',
    prepTimeMinutes: Number(recipe.prepTimeMinutes) || 0,
    cookTimeMinutes: Number(recipe.cookTimeMinutes) || 0,
    baseServings: Number(recipe.baseServings || recipe.servings) || 2,
    image: recipe.image || null,
    ingredients: Array.isArray(recipe.ingredients) ? recipe.ingredients : [],
    steps: Array.isArray(recipe.steps) ? recipe.steps : [],
    source: recipe.source || 'demo',
  }
}

/**
 * Single source of truth for Cooking Assistant progress AND Cooking History.
 * Persists in-progress and completed cooking sessions in localStorage
 * (`srg_cooking_sessions_v1`), synced across tabs.
 */
export function useCookingProgress() {
  const [sessions, setSessions] = useState(loadSessions)

  useEffect(() => {
    function handleStorageChange(event) {
      if (event.key === COOKING_SESSIONS_STORAGE_KEY) {
        try {
          const parsed = event.newValue ? JSON.parse(event.newValue) : []
          if (Array.isArray(parsed)) setSessions(parsed)
        } catch {
          // Ignore malformed external updates
        }
      }
    }
    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [])

  const getSession = useCallback(
    (recipeId) => sessions.find((item) => item.recipeId === recipeId) || null,
    [sessions],
  )

  const upsertSession = useCallback((recipe, updates = {}) => {
    if (!recipe || !recipe.id) return
    const now = new Date().toISOString()
    const totalSteps = Array.isArray(recipe.steps) ? recipe.steps.length : 0

    setSessions((prev) => {
      const existing = prev.find((item) => item.recipeId === recipe.id)
      const completedStepIndexes = Array.isArray(updates.completedStepIndexes)
        ? [...new Set(updates.completedStepIndexes)].sort((a, b) => a - b)
        : existing?.completedStepIndexes || []

      const allDone = totalSteps > 0 && completedStepIndexes.length >= totalSteps
      const status =
        updates.status ||
        (allDone ? 'completed' : 'in-progress')

      const nextEntry = {
        recipeId: recipe.id,
        recipe: toRecipeSnapshot(recipe),
        currentStepIndex:
          typeof updates.currentStepIndex === 'number'
            ? updates.currentStepIndex
            : existing?.currentStepIndex || 0,
        completedStepIndexes,
        servings:
          typeof updates.servings === 'number'
            ? updates.servings
            : existing?.servings || recipe.servings || recipe.baseServings || 2,
        totalSteps,
        status,
        startedAt: existing?.startedAt || now,
        updatedAt: now,
        completedAt:
          status === 'completed'
            ? existing?.completedAt || now
            : null,
        fromLeftovers: Boolean(updates.fromLeftovers ?? existing?.fromLeftovers),
      }

      const rest = prev.filter((item) => item.recipeId !== recipe.id)
      const next = [nextEntry, ...rest].slice(0, MAX_SESSIONS)
      saveSessions(next)
      return next
    })
  }, [])

  const markSessionCompleted = useCallback(
    (recipe, { servings, fromLeftovers } = {}) => {
      if (!recipe || !recipe.id) return
      const totalSteps = Array.isArray(recipe.steps) ? recipe.steps.length : 0
      const allIndexes = Array.from({ length: totalSteps }, (_, idx) => idx)
      upsertSession(recipe, {
        currentStepIndex: Math.max(0, totalSteps - 1),
        completedStepIndexes: allIndexes,
        servings,
        status: 'completed',
        fromLeftovers: Boolean(fromLeftovers || recipe.fromLeftovers),
      })
    },
    [upsertSession],
  )

  const restartSession = useCallback(
    (recipe, { servings } = {}) => {
      if (!recipe || !recipe.id) return
      const now = new Date().toISOString()
      const totalSteps = Array.isArray(recipe.steps) ? recipe.steps.length : 0

      setSessions((prev) => {
        const nextEntry = {
          recipeId: recipe.id,
          recipe: toRecipeSnapshot(recipe),
          currentStepIndex: 0,
          completedStepIndexes: [],
          servings: servings || recipe.servings || recipe.baseServings || 2,
          totalSteps,
          status: 'in-progress',
          startedAt: now,
          updatedAt: now,
          completedAt: null,
        }
        const rest = prev.filter((item) => item.recipeId !== recipe.id)
        const next = [nextEntry, ...rest].slice(0, MAX_SESSIONS)
        saveSessions(next)
        return next
      })
    },
    [],
  )

  const removeSession = useCallback((recipeId) => {
    setSessions((prev) => {
      const next = prev.filter((item) => item.recipeId !== recipeId)
      saveSessions(next)
      return next
    })
  }, [])

  const clearAllSessions = useCallback(() => {
    setSessions([])
    saveSessions([])
  }, [])

  const inProgressSessions = useMemo(
    () => sessions.filter((item) => item.status === 'in-progress'),
    [sessions],
  )

  const completedSessions = useMemo(
    () => sessions.filter((item) => item.status === 'completed'),
    [sessions],
  )

  const leftoverCompletedCount = useMemo(
    () => completedSessions.filter((item) => item.fromLeftovers).length,
    [completedSessions],
  )

  return {
    sessions,
    inProgressSessions,
    completedSessions,
    leftoverCompletedCount,
    getSession,
    upsertSession,
    markSessionCompleted,
    restartSession,
    removeSession,
    clearAllSessions,
  }
}
