/**
 * Pure helper utilities for the Smart Cooking Assistant:
 * - Serving-size calculation preserving original quantities
 * - Readable fraction formatting (e.g., 0.5 -> ½, 1.25 -> 1 ¼)
 * - Step duration extraction for one-click cooking timers
 * - Relevant ingredient matching per step
 * - Context-aware culinary tips
 */

const FRACTION_GLYPHS = [
  { value: 0.25, label: '¼' },
  { value: 0.33, label: '⅓' },
  { value: 0.5, label: '½' },
  { value: 0.67, label: '⅔' },
  { value: 0.75, label: '¾' },
]

/**
 * Exact formula requested by spec:
 * New quantity = Original quantity × New servings / Original servings
 */
export function calculateScaledQuantity(originalQty, newServings, originalServings) {
  const qty = Number(originalQty)
  const next = Number(newServings)
  const base = Number(originalServings) || 1
  if (!Number.isFinite(qty) || !Number.isFinite(next) || base <= 0) return originalQty
  return (qty * next) / base
}

/**
 * Format numeric quantities into readable fractions where appropriate.
 * Example: 0.5 -> "½", 1.5 -> "1 ½", 150 -> "150", 0.33 -> "⅓".
 */
export function formatReadableQuantity(value) {
  const num = Number(value)
  if (!Number.isFinite(num) || num <= 0) return String(value ?? '')

  // Keep larger metric numbers crisp (grams, ml, etc.)
  if (num >= 10) {
    return String(Math.round(num))
  }

  const whole = Math.floor(num + 0.001)
  const remainder = num - whole

  if (remainder < 0.08) {
    return String(whole || Number(num.toFixed(1)))
  }
  if (remainder > 0.92) {
    return String(whole + 1)
  }

  // Match nearest common culinary fraction
  let best = null
  let bestDiff = 0.09
  for (const glyph of FRACTION_GLYPHS) {
    const diff = Math.abs(remainder - glyph.value)
    if (diff < bestDiff) {
      bestDiff = diff
      best = glyph.label
    }
  }

  if (best) {
    return whole > 0 ? `${whole} ${best}` : best
  }

  return String(Number(num.toFixed(1)))
}

/**
 * Format seconds as MM:SS or HH:MM:SS for the cooking timer display.
 */
export function formatTimerSeconds(totalSeconds) {
  const clamped = Math.max(0, Math.floor(Number(totalSeconds) || 0))
  const hours = Math.floor(clamped / 3600)
  const minutes = Math.floor((clamped % 3600) / 60)
  const seconds = clamped % 60
  const pad = (n) => String(n).padStart(2, '0')
  if (hours > 0) return `${hours}:${pad(minutes)}:${pad(seconds)}`
  return `${pad(minutes)}:${pad(seconds)}`
}

/**
 * Extract cooking duration from step text so users can launch a timer with one tap.
 * Returns { seconds, label } or null if no time cue is present.
 */
export function detectStepDuration(stepText) {
  const text = String(stepText || '').toLowerCase()
  if (!text) return null

  // Range in minutes, e.g., "18–20 minutes" or "6-8 min"
  const minRange = text.match(/(\d+)\s*[–-]\s*(\d+)\s*(?:minutes?|mins?)/)
  if (minRange) {
    const low = Number(minRange[1])
    const high = Number(minRange[2])
    const midpoint = Math.round((low + high) / 2)
    return { seconds: midpoint * 60, label: `${low}–${high} min` }
  }

  // Single duration in minutes
  const minMatch = text.match(/(\d+)\s*(?:more\s+)?(?:minutes?|mins?)/)
  if (minMatch) {
    const mins = Number(minMatch[1])
    return { seconds: mins * 60, label: `${mins} min` }
  }

  // Seconds, e.g., "30 seconds" or "90 seconds"
  const secMatch = text.match(/(\d+)\s*(?:seconds?|secs?)/)
  if (secMatch) {
    const secs = Number(secMatch[1])
    return { seconds: secs, label: secs >= 60 ? `${secs} sec` : `${secs} sec` }
  }

  return null
}

/**
 * Find recipe ingredients referenced in the current step text.
 */
export function getStepIngredients(stepText, scaledIngredients = []) {
  const text = String(stepText || '').toLowerCase()
  if (!text) return []

  return scaledIngredients.filter((item) => {
    const name = String(item.name || '').toLowerCase()
    if (!name) return false
    if (text.includes(name)) return true
    // Match significant words (e.g., "spinach" inside "Fresh Spinach")
    const tokens = name.split(/\s+/).filter((word) => word.length >= 4)
    return tokens.some((word) => text.includes(word))
  })
}

/**
 * Provide a grounded, practical cooking tip matching the step's technique.
 */
export function getStepCookingTip(stepText) {
  const text = String(stepText || '').toLowerCase()

  if (text.includes('rinse') || text.includes('soak')) {
    return 'Rinsing excess surface starch helps grains cook fluffy and separate cleanly.'
  }
  if (text.includes('boil') || text.includes('al dente')) {
    return 'Salt pasta water generously and taste a minute early—pasta finishes cooking in the sauce.'
  }
  if (text.includes('blanch') || text.includes('shock')) {
    return 'Cold water stops cooking instantly and keeps leafy greens bright emerald.'
  }
  if (text.includes('garlic')) {
    return 'Keep garlic moving over medium-low heat—once browned too far, it turns bitter.'
  }
  if (text.includes('simmer') || text.includes('covered')) {
    return 'A gentle simmer prevents scorching and lets flavours meld evenly without drying out.'
  }
  if (text.includes('toast') || text.includes('sear') || text.includes('brown')) {
    return 'Let the pan fully preheat first and avoid overcrowding for crisp, golden edges.'
  }
  if (text.includes('whisk') || text.includes('egg')) {
    return 'Remove eggs from direct heat while still slightly glossy; residual warmth finishes them gently.'
  }
  if (text.includes('spinach') && text.includes('wilt')) {
    return 'Add spinach right at the end so it stays tender and vibrant rather than overcooked.'
  }
  if (text.includes('serve') || text.includes('garnish') || text.includes('rest')) {
    return 'Taste once more before serving—a pinch of salt or squeeze of citrus often wakes up the dish.'
  }
  if (text.includes('bake')) {
    return 'Rotate the dish halfway through baking if your oven browns unevenly on one side.'
  }
  return 'Prep nearby tools and pre-measured ingredients first so this step stays calm and unhurried.'
}
