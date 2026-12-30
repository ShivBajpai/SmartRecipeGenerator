import {
  CURRENCY_SYMBOL,
  SHOPPING_CATEGORIES,
  SHOPPING_CATEGORY_LOOKUP,
} from './shoppingConstants.js'

export function generateShoppingItemId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `shop_${crypto.randomUUID()}`
  }
  return `shop_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
}

export function getShoppingCategoryMeta(categoryId) {
  return (
    SHOPPING_CATEGORY_LOOKUP[categoryId] ||
    SHOPPING_CATEGORIES[SHOPPING_CATEGORIES.length - 1]
  )
}

export function formatPrice(price) {
  const num = Number(price)
  if (!Number.isFinite(num) || num < 0) return ''
  return `${CURRENCY_SYMBOL}${Number.isInteger(num) ? num : num.toFixed(2)}`
}

export function formatItemQuantity(quantity, unit) {
  const num = Number(quantity)
  if (!Number.isFinite(num)) return String(unit || '').trim()
  const formatted =
    num >= 10
      ? String(Math.round(num))
      : Number.isInteger(num)
        ? String(num)
        : String(Number(num.toFixed(2)))
  if (num === 1 && unit === 'pieces') return '1 piece'
  if (num === 1 && unit === 'cups') return '1 cup'
  if (num === 1 && unit === 'slices') return '1 slice'
  if (num === 1 && unit === 'cloves') return '1 clove'
  if (num === 1 && unit === 'stalks') return '1 stalk'
  return `${formatted} ${unit}`.trim()
}

export function normalizeItemName(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
}

export function normalizeUnit(unit) {
  const raw = String(unit || '').trim().toLowerCase()
  if (raw === 'gram' || raw === 'grams') return 'g'
  if (raw === 'kilogram' || raw === 'kilograms' || raw === 'kgs') return 'kg'
  if (raw === 'l' || raw === 'liter' || raw === 'liters' || raw === 'litres') return 'litre'
  if (raw === 'millilitre' || raw === 'millilitres' || raw === 'milliliter') return 'ml'
  if (raw === 'piece' || raw === 'pcs' || raw === 'pc') return 'pieces'
  if (raw === 'cup') return 'cups'
  if (raw === 'slice') return 'slices'
  if (raw === 'clove') return 'cloves'
  if (raw === 'stalk') return 'stalks'
  if (raw === 'tablespoon' || raw === 'tablespoons') return 'tbsp'
  if (raw === 'teaspoon' || raw === 'teaspoons') return 'tsp'
  return raw || 'pieces'
}

const MASS_TO_GRAMS = { g: 1, kg: 1000 }
const VOL_TO_ML = { ml: 1, litre: 1000 }

/**
 * Safely combine two quantities only when units are identical or share an
 * exact metric family (g/kg or ml/litre). Never guesses incompatible conversions.
 */
export function combineCompatibleQuantities(qtyA, unitA, qtyB, unitB) {
  const a = Number(qtyA)
  const b = Number(qtyB)
  const normA = normalizeUnit(unitA)
  const normB = normalizeUnit(unitB)

  if (!Number.isFinite(a) || !Number.isFinite(b)) {
    return { merged: false }
  }

  if (normA === normB) {
    return { merged: true, quantity: Number((a + b).toFixed(2)), unit: normA }
  }

  if (MASS_TO_GRAMS[normA] && MASS_TO_GRAMS[normB]) {
    const grams = a * MASS_TO_GRAMS[normA] + b * MASS_TO_GRAMS[normB]
    if (grams >= 1000) {
      return { merged: true, quantity: Number((grams / 1000).toFixed(2)), unit: 'kg' }
    }
    return { merged: true, quantity: Math.round(grams), unit: 'g' }
  }

  if (VOL_TO_ML[normA] && VOL_TO_ML[normB]) {
    const ml = a * VOL_TO_ML[normA] + b * VOL_TO_ML[normB]
    if (ml >= 1000) {
      return { merged: true, quantity: Number((ml / 1000).toFixed(2)), unit: 'litre' }
    }
    return { merged: true, quantity: Math.round(ml), unit: 'ml' }
  }

  return { merged: false }
}

/**
 * Convert a pair of quantities to the same base unit if possible,
 * returning { comparable: true, haveBase, needBase, diffBase, baseUnit } or { comparable: false }.
 */
function compareQuantities(haveQty, haveUnit, needQty, needUnit) {
  const have = Number(haveQty)
  const need = Number(needQty)
  const uHave = normalizeUnit(haveUnit)
  const uNeed = normalizeUnit(needUnit)

  if (!Number.isFinite(have) || !Number.isFinite(need)) return { comparable: false }

  if (uHave === uNeed) {
    return { comparable: true, haveBase: have, needBase: need, diffBase: need - have, baseUnit: uNeed }
  }

  if (MASS_TO_GRAMS[uHave] && MASS_TO_GRAMS[uNeed]) {
    const haveG = have * MASS_TO_GRAMS[uHave]
    const needG = need * MASS_TO_GRAMS[uNeed]
    return { comparable: true, haveBase: haveG, needBase: needG, diffBase: needG - haveG, baseUnit: 'g' }
  }

  if (VOL_TO_ML[uHave] && VOL_TO_ML[uNeed]) {
    const haveMl = have * VOL_TO_ML[uHave]
    const needMl = need * VOL_TO_ML[uNeed]
    return { comparable: true, haveBase: haveMl, needBase: needMl, diffBase: needMl - haveMl, baseUnit: 'ml' }
  }

  return { comparable: false }
}

function namesMatchPantry(pantryNameRaw, targetNameRaw) {
  const p = normalizeItemName(pantryNameRaw)
  const t = normalizeItemName(targetNameRaw)
  if (!p || !t) return false
  if (p === t || p.includes(t) || t.includes(p)) return true
  const pTokens = p.split(' ').filter((tok) => tok.length >= 3)
  const tTokens = t.split(' ').filter((tok) => tok.length >= 3)
  return pTokens.some((tok) =>
    tTokens.some((x) => x === tok || x.startsWith(tok) || tok.startsWith(x)),
  )
}

/**
 * Evaluate a recipe ingredient against the user's real My Ingredients inventory.
 * Handles incompatible units honestly rather than making unsafe conversions.
 */
export function compareIngredientWithInventory(
  ingredientName,
  requiredQty,
  requiredUnit,
  pantryItems = [],
) {
  const matches = pantryItems.filter((item) =>
    namesMatchPantry(item.name, ingredientName),
  )

  if (matches.length === 0) {
    return {
      status: 'missing',
      quantityToBuy: Number(requiredQty) || 1,
      unitToBuy: normalizeUnit(requiredUnit),
      note: '',
    }
  }

  const matched = matches[0]
  const comparison = compareQuantities(
    matched.quantity,
    matched.unit,
    requiredQty,
    requiredUnit,
  )

  if (!comparison.comparable) {
    return {
      status: 'check-unit',
      quantityToBuy: Number(requiredQty) || 1,
      unitToBuy: normalizeUnit(requiredUnit),
      pantryLabel: `${formatItemQuantity(matched.quantity, matched.unit)} in pantry`,
      note: `Unit differs (${matched.unit} vs ${requiredUnit}) — double-check amount`,
    }
  }

  if (comparison.diffBase <= 0.01) {
    return {
      status: 'sufficient',
      quantityToBuy: 0,
      unitToBuy: normalizeUnit(requiredUnit),
      pantryLabel: `${formatItemQuantity(matched.quantity, matched.unit)} in pantry`,
      note: '',
    }
  }

  // Convert positive shortage to a clean readable unit
  let shortageQty = Number(comparison.diffBase.toFixed(2))
  let shortageUnit = comparison.baseUnit
  if (shortageUnit === 'g' && shortageQty >= 1000) {
    shortageQty = Number((shortageQty / 1000).toFixed(2))
    shortageUnit = 'kg'
  } else if (shortageUnit === 'ml' && shortageQty >= 1000) {
    shortageQty = Number((shortageQty / 1000).toFixed(2))
    shortageUnit = 'litre'
  }

  return {
    status: 'insufficient',
    quantityToBuy: shortageQty,
    unitToBuy: shortageUnit,
    pantryLabel: `Have ${formatItemQuantity(matched.quantity, matched.unit)}`,
    note: `Need ${formatItemQuantity(shortageQty, shortageUnit)} more`,
  }
}

/**
 * Infer a helpful shopping category for ingredients added from recipes.
 */
export function inferShoppingCategory(name) {
  const n = normalizeItemName(name)
  if (/(spinach|tomato|garlic|onion|scallion|chive|pepper|carrot|potato|kale|chard|broccoli|herb|cilantro|basil|parsley)/.test(n)) {
    return 'Vegetables'
  }
  if (/(lime|lemon|apple|banana|mango|berry|avocado|orange|fruit)/.test(n)) {
    return 'Fruits'
  }
  if (/(milk|cheese|mozzarella|parmesan|cheddar|gruyere|butter|ghee|yogurt|curd|paneer|cream|egg)/.test(n)) {
    return 'Dairy'
  }
  if (/(rice|pasta|penne|dal|lentil|bean|tortilla|roti|flour|oat|quinoa)/.test(n)) {
    return 'Grains'
  }
  if (/(turmeric|cardamom|cumin|paprika|cinnamon|chili|spice|salt|masala|curry powder)/.test(n)) {
    return 'Spices'
  }
  if (/(chicken|beef|pork|fish|salmon|shrimp|prawn|mutton|meat|seafood)/.test(n)) {
    return 'Meat & Seafood'
  }
  if (/(bread|sourdough|bun|ciabatta|loaf|bagel|croissant)/.test(n)) {
    return 'Bakery'
  }
  if (/(juice|coffee|tea|soda|water|drink)/.test(n)) {
    return 'Beverages'
  }
  if (/(soap|foil|towel|bag|cleaner|sponge)/.test(n)) {
    return 'Household'
  }
  return 'Others'
}

export function filterAndSortShoppingItems(
  items,
  { searchQuery = '', category = 'All', status = 'All', sortBy = 'name-asc' } = {},
) {
  const query = searchQuery.trim().toLowerCase()

  const filtered = items.filter((item) => {
    const matchesCategory = category === 'All' || item.category === category
    const matchesStatus =
      status === 'All' ||
      (status === 'purchased' ? item.purchased : !item.purchased)
    const matchesSearch =
      !query ||
      item.name.toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query) ||
      String(item.notes || '').toLowerCase().includes(query) ||
      (item.sources || []).some((src) => src.toLowerCase().includes(query))

    return matchesCategory && matchesStatus && matchesSearch
  })

  return [...filtered].sort((a, b) => {
    if (sortBy === 'category') {
      const catDiff = a.category.localeCompare(b.category)
      if (catDiff !== 0) return catDiff
      return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
    }
    if (sortBy === 'recent') {
      return String(b.updatedAt || b.createdAt).localeCompare(
        String(a.updatedAt || a.createdAt),
      )
    }
    return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
  })
}

export function groupItemsByCategory(items) {
  const map = new Map()
  for (const item of items) {
    const list = map.get(item.category) || []
    list.push(item)
    map.set(item.category, list)
  }
  return SHOPPING_CATEGORIES.filter((cat) => map.has(cat.id)).map((cat) => ({
    category: cat,
    items: map.get(cat.id),
  }))
}

/**
 * Generate a clean, shareable plain-text checklist for Copy Shopping List.
 */
export function formatShoppingListAsText(items, estimatedTotal = null) {
  const pending = items.filter((item) => !item.purchased)
  const purchased = items.filter((item) => item.purchased)
  const lines = ['YumAi Shopping List', '-------------------']

  if (pending.length > 0) {
    lines.push('', 'TO BUY:')
    for (const group of groupItemsByCategory(pending)) {
      lines.push(`\n${group.category.label}:`)
      for (const item of group.items) {
        const qty = formatItemQuantity(item.quantity, item.unit)
        const price = item.estimatedPrice ? ` (${formatPrice(item.estimatedPrice)})` : ''
        const source = item.sources?.length ? ` [for ${item.sources.join(', ')}]` : ''
        lines.push(`- [ ] ${item.name} — ${qty}${price}${source}`)
      }
    }
  }

  if (purchased.length > 0) {
    lines.push('', 'ALREADY PURCHASED:')
    for (const item of purchased) {
      lines.push(`- [x] ${item.name} — ${formatItemQuantity(item.quantity, item.unit)}`)
    }
  }

  if (estimatedTotal !== null) {
    lines.push('', `Estimated Total: ${formatPrice(estimatedTotal)}`)
  }

  return lines.join('\n')
}
