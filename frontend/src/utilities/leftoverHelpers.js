import { formatDisplayDate, formatQuantity } from './ingredientHelpers'
import {
  LEFTOVER_CATEGORIES,
  LEFTOVER_CATEGORY_LOOKUP,
} from './leftoverConstants'

export { formatDisplayDate, formatQuantity }

export function generateLeftoverId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `leftover_${crypto.randomUUID()}`
  }
  return `leftover_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
}

export function getTodayIso() {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getLeftoverCategoryMeta(categoryId) {
  return (
    LEFTOVER_CATEGORY_LOOKUP[categoryId] ||
    LEFTOVER_CATEGORIES[LEFTOVER_CATEGORIES.length - 1]
  )
}

function parseIsoDayDiff(isoDate) {
  if (!isoDate) return null
  const [year, month, day] = String(isoDate).split('-').map(Number)
  if (!year || !month || !day) return null
  const target = new Date(year, month - 1, day)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
}

/**
 * Compute neutral, date-based status label from the dates entered by the user.
 * Never claims food is safe or unsafe based solely on its date.
 */
export function getLeftoverStatusInfo(leftover) {
  const useByDiff = parseIsoDayDiff(leftover?.useByDate)
  const storedDiff = parseIsoDayDiff(leftover?.dateStored)

  if (useByDiff !== null) {
    if (useByDiff < 0) {
      const daysAgo = Math.abs(useByDiff)
      return {
        status: 'passed',
        label: 'Date Passed',
        detail:
          daysAgo === 1
            ? '1 day past entered date'
            : `${daysAgo} days past entered date`,
        badgeClass: 'bg-danger-light text-danger border-danger/25',
        dotClass: 'bg-danger',
      }
    }

    if (useByDiff <= 2) {
      return {
        status: 'soon',
        label: 'Use Soon',
        detail:
          useByDiff === 0
            ? 'Entered date is today'
            : useByDiff === 1
              ? '1 day until entered date'
              : `${useByDiff} days until entered date`,
        badgeClass: 'bg-amber-light text-amber border-amber/25',
        dotClass: 'bg-amber',
      }
    }
  }

  // Fallback for items with no use-by date stored long ago (e.g., 4+ days ago)
  if (useByDiff === null && storedDiff !== null && storedDiff <= -4) {
    const daysStored = Math.abs(storedDiff)
    return {
      status: 'soon',
      label: 'Use Soon',
      detail: `Stored ${daysStored} days ago`,
      badgeClass: 'bg-amber-light text-amber border-amber/25',
      dotClass: 'bg-amber',
    }
  }

  let detail = 'Added recently'
  if (storedDiff === 0) detail = 'Stored today'
  else if (storedDiff === -1) detail = 'Stored yesterday'
  else if (storedDiff !== null && storedDiff < -1) {
    detail = `Stored ${Math.abs(storedDiff)} days ago`
  }

  return {
    status: 'fresh',
    label: 'Freshly Added',
    detail,
    badgeClass: 'bg-sage-light text-sage-dark border-sage/20',
    dotClass: 'bg-sage',
  }
}

export function filterAndSortLeftovers(
  leftovers,
  { searchQuery = '', category = 'All', status = 'All', sortBy = 'recent' } = {},
) {
  const query = searchQuery.trim().toLowerCase()

  const filtered = leftovers.filter((item) => {
    const matchesCategory = category === 'All' || item.category === category
    const matchesQuery =
      !query ||
      item.name.toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query) ||
      String(item.notes || '').toLowerCase().includes(query)

    const statusInfo = getLeftoverStatusInfo(item)
    const matchesStatus = status === 'All' || statusInfo.status === status

    return matchesCategory && matchesQuery && matchesStatus
  })

  return [...filtered].sort((a, b) => {
    if (sortBy === 'use-by-asc') {
      if (!a.useByDate && !b.useByDate) {
        return String(b.updatedAt || b.createdAt).localeCompare(
          String(a.updatedAt || a.createdAt),
        )
      }
      if (!a.useByDate) return 1
      if (!b.useByDate) return -1
      return a.useByDate.localeCompare(b.useByDate)
    }
    if (sortBy === 'name-asc') {
      return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
    }
    // Default: recently added
    return String(b.updatedAt || b.createdAt).localeCompare(
      String(a.updatedAt || a.createdAt),
    )
  })
}
