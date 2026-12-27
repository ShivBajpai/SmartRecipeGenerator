import {
  ALLOWED_IMAGE_LABEL,
  ALLOWED_IMAGE_TYPES,
  CATEGORY_LOOKUP,
  INGREDIENT_CATEGORIES,
  MAX_IMAGE_SIZE_BYTES,
} from './ingredientConstants.js'

/**
 * Generate a unique client-side id until backend database ids are wired up.
 */
export function generateIngredientId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `ing_${crypto.randomUUID()}`
  }
  return `ing_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
}

export function getCategoryMeta(categoryId) {
  return (
    CATEGORY_LOOKUP[categoryId] ||
    INGREDIENT_CATEGORIES[INGREDIENT_CATEGORIES.length - 1]
  )
}

export function formatQuantity(quantity, unit) {
  const num = Number(quantity)
  if (!Number.isFinite(num)) return `— ${unit || ''}`.trim()
  const formatted = Number.isInteger(num) ? String(num) : String(Number(num.toFixed(2)))
  if (num === 1 && unit === 'pieces') return '1 piece'
  if (num === 1 && unit === 'cups') return '1 cup'
  return `${formatted} ${unit}`
}

export function formatDisplayDate(isoDate) {
  if (!isoDate) return ''
  const [year, month, day] = isoDate.split('-').map(Number)
  if (!year || !month || !day) return isoDate
  const date = new Date(year, month - 1, day)
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

/**
 * Return neutral, honest expiry-date metadata.
 * Deliberately avoids claiming that any ingredient is safe to consume
 * based solely on the listed expiry date.
 */
export function getExpiryInfo(expiryDate) {
  if (!expiryDate) {
    return {
      status: 'none',
      label: 'No expiry date',
      dateText: '',
      hint: '',
      badgeClass: 'bg-cream-dark text-ink-muted',
    }
  }

  const [year, month, day] = expiryDate.split('-').map(Number)
  if (!year || !month || !day) {
    return {
      status: 'none',
      label: expiryDate,
      dateText: '',
      hint: 'Check item before using',
      badgeClass: 'bg-cream-dark text-ink-muted',
    }
  }

  const target = new Date(year, month - 1, day)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  const dateText = formatDisplayDate(expiryDate)

  if (diffDays < 0) {
    const daysAgo = Math.abs(diffDays)
    return {
      status: 'past',
      label: daysAgo === 1 ? '1 day past date' : `${daysAgo} days past date`,
      dateText,
      hint: 'Inspect before using',
      badgeClass: 'bg-danger-light text-danger border border-danger/20',
    }
  }

  if (diffDays === 0) {
    return {
      status: 'today',
      label: 'Date is today',
      dateText,
      hint: 'Check condition before use',
      badgeClass: 'bg-amber-light text-amber border border-amber/20',
    }
  }

  if (diffDays <= 3) {
    return {
      status: 'soon',
      label: diffDays === 1 ? '1 day remaining' : `${diffDays} days remaining`,
      dateText,
      hint: 'Check condition before use',
      badgeClass: 'bg-amber-light text-amber border border-amber/20',
    }
  }

  return {
    status: 'later',
    label: `Listed: ${dateText}`,
    dateText,
    hint: 'Always inspect before use',
    badgeClass: 'bg-sage-light/70 text-sage-dark border border-sage/15',
  }
}

export function validateImageFile(file) {
  if (!file) return { valid: false, error: 'Please select an image file.' }

  const mime = file.type === 'image/jpg' ? 'image/jpeg' : file.type
  if (!ALLOWED_IMAGE_TYPES.includes(mime)) {
    return {
      valid: false,
      error: `Unsupported image format. Please choose ${ALLOWED_IMAGE_LABEL}.`,
    }
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    const maxMb = (MAX_IMAGE_SIZE_BYTES / (1024 * 1024)).toFixed(0)
    return {
      valid: false,
      error: `Image is too large. Please keep files under ${maxMb} MB.`,
    }
  }

  return { valid: true, error: null }
}

/**
 * Resize and compress a user-uploaded image into a compact JPEG thumbnail data URL
 * so preview persistence never dumps multi-MB raw files into localStorage.
 */
export function compressImageToThumbnail(file, maxDimension = 480, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read the selected image file.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Could not decode the selected image file.'))
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height, 1))
        const width = Math.max(1, Math.round(img.width * scale))
        const height = Math.max(1, Math.round(img.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(String(reader.result))
          return
        }
        ctx.drawImage(img, 0, 0, width, height)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

export function findDuplicateIngredient(ingredients, candidateName, excludeId = null) {
  const norm = String(candidateName || '').trim().toLowerCase().replace(/\s+/g, ' ')
  if (!norm || !Array.isArray(ingredients)) return null
  return (
    ingredients.find((item) => {
      if (excludeId && item.id === excludeId) return false
      const existingNorm = String(item.name || '').trim().toLowerCase().replace(/\s+/g, ' ')
      return existingNorm === norm
    }) || null
  )
}

export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Could not read the selected image file.'))
    reader.readAsDataURL(file)
  })
}

export function countSoonExpiring(ingredients, daysThreshold = 3) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  return ingredients.filter((item) => {
    if (!item.expiryDate) return false
    const [year, month, day] = item.expiryDate.split('-').map(Number)
    if (!year || !month || !day) return false
    const target = new Date(year, month - 1, day)
    const diffDays = Math.round(
      (target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
    )
    return diffDays <= daysThreshold
  }).length
}

export function filterAndSortIngredients(
  ingredients,
  { searchQuery = '', category = 'All', sortBy = 'name-asc' } = {},
) {
  const normalizedQuery = searchQuery.trim().toLowerCase()

  const filtered = ingredients.filter((item) => {
    const matchesCategory = category === 'All' || item.category === category
    const matchesSearch =
      !normalizedQuery ||
      item.name.toLowerCase().includes(normalizedQuery) ||
      item.category.toLowerCase().includes(normalizedQuery)
    return matchesCategory && matchesSearch
  })

  return [...filtered].sort((a, b) => {
    if (sortBy === 'name-desc') {
      return b.name.localeCompare(a.name, undefined, { sensitivity: 'base' })
    }
    if (sortBy === 'expiry-asc') {
      if (!a.expiryDate && !b.expiryDate) return a.name.localeCompare(b.name)
      if (!a.expiryDate) return 1
      if (!b.expiryDate) return -1
      return a.expiryDate.localeCompare(b.expiryDate)
    }
    if (sortBy === 'recent') {
      return String(b.updatedAt || b.createdAt).localeCompare(
        String(a.updatedAt || a.createdAt),
      )
    }
    // Default alphabetical (A - Z)
    return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
  })
}
