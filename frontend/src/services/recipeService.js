import apiClient, { isBackendConfigured } from './apiClient'
import { SAMPLE_RECIPES } from '../utilities/sampleRecipesData'

/**
 * YumAi Pantry-Aware AI Recipe Engine.
 *
 * Exact backend route on GitHub origin/main (31fbf57):
 *   POST /api/recipes/generate
 *   Body:     { ingredients: string[], cuisine: string, diet: string, max_time: int, servings: int }
 *   Response: { success: true, recipes: [{ id, name, description, cuisine, preparation_time,
 *               cooking_time, difficulty, servings, ingredients, missing_ingredients,
 *               instructions, substitutions, match_percentage }] }
 *
 * Intelligent local subset discovery (demo mode):
 * - Efficient O(R * I) indexed matching — NEVER enumerates exponential 2^n permutations.
 * - Normalizes plurals & common culinary aliases (capsicum/bell pepper, aloo/potato, etc.).
 * - Automatically discovers 2-item, 3-item, 4+, and full-pool recipe matches.
 * - Deduplicates strictly by id & normalized title.
 * - Categorizes & ranks into:
 *     1. ready   ("Ready to Cook"  — 0 missing ingredients)
 *     2. almost  ("Almost There"   — 1–2 missing ingredients)
 *     3. explore ("Explore More"   — 3+ missing ingredients)
 */
const RECIPE_API_ENDPOINT = '/api/recipes/generate'

export function isRecipeApiConfigured() {
  return Boolean(isBackendConfigured() && RECIPE_API_ENDPOINT)
}

function mapTimeBucketToMaxMinutes(bucket) {
  if (bucket === 'under-15') return 15
  if (bucket === '15-30') return 30
  if (bucket === '30-60') return 60
  if (bucket === 'over-60') return 120
  return 45
}

// Common culinary synonym groups (normalized lowercase)
const ALIAS_GROUPS = [
  ['potato', 'potatoes', 'aloo'],
  ['onion', 'onions', 'pyaz'],
  ['tomato', 'tomatoes', 'roma tomatoes', 'cherry tomatoes', 'tamatar'],
  ['capsicum', 'bell pepper', 'bell peppers', 'shimla mirch', 'sweet pepper'],
  ['bread', 'sourdough', 'sourdough bread', 'toast', 'loaf'],
  ['cheese', 'mozzarella', 'mozzarella cheese', 'cheddar', 'cheddar cheese', 'parmesan', 'parmesan cheese', 'gruyere', 'gruyere cheese'],
  ['spinach', 'fresh spinach', 'baby spinach', 'palak'],
  ['milk', 'whole milk', 'dairy milk'],
  ['rice', 'basmati', 'basmati rice', 'cooked rice', 'cooked basmati rice'],
  ['egg', 'eggs', 'anda'],
  ['turmeric', 'turmeric powder', 'haldi'],
  ['coriander', 'cilantro', 'dhaniya'],
  ['yogurt', 'curd', 'dahi'],
  ['garlic', 'lahsun'],
  ['chili', 'chilli', 'green chili'],
  ['chicken', 'chicken breast', 'chicken thighs'],
  ['lime', 'lemon', 'nimbu'],
]

const ALIAS_LOOKUP = new Map()
for (let g = 0; g < ALIAS_GROUPS.length; g += 1) {
  for (const term of ALIAS_GROUPS[g]) {
    ALIAS_LOOKUP.set(term, `group_${g}`)
  }
}

export function normalizeIngredientName(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
}

function getCanonicalKey(raw) {
  const clean = normalizeIngredientName(raw)
  if (!clean) return ''
  if (ALIAS_LOOKUP.has(clean)) return ALIAS_LOOKUP.get(clean)
  // Singularize simple plurals
  if (clean.endsWith('es') && clean.length > 4) return clean.slice(0, -2)
  if (clean.endsWith('s') && clean.length > 3 && !clean.endsWith('ss')) return clean.slice(0, -1)
  return clean
}

export function ingredientsMatch(selectedRaw, recipeIngredientRaw) {
  const selected = normalizeIngredientName(selectedRaw)
  const target = normalizeIngredientName(recipeIngredientRaw)
  if (!selected || !target) return false
  if (selected === target) return true

  const keyA = getCanonicalKey(selected)
  const keyB = getCanonicalKey(target)
  if (keyA && keyB && keyA === keyB) return true

  if (target.includes(selected) || selected.includes(target)) return true

  // Check alias-group overlap across tokens (e.g. "Half-Bunch Fresh Spinach" vs "Spinach")
  const tokensA = selected.split(' ').filter((tok) => tok.length >= 3)
  const tokensB = target.split(' ').filter((tok) => tok.length >= 3)
  return tokensA.some((a) => {
    const ka = getCanonicalKey(a)
    return tokensB.some((b) => ka === getCanonicalKey(b) || b.startsWith(a) || a.startsWith(b))
  })
}

export function matchesCookingTime(totalMinutes, bucket) {
  if (!bucket || bucket === 'any') return true
  if (bucket === 'under-15') return totalMinutes < 15
  if (bucket === '15-30') return totalMinutes >= 15 && totalMinutes <= 30
  if (bucket === '30-60') return totalMinutes > 30 && totalMinutes <= 60
  if (bucket === 'over-60') return totalMinutes > 60
  return true
}

export function scaleRecipeQuantity(quantity, factor) {
  const num = Number(quantity)
  if (!Number.isFinite(num) || num <= 0) return String(quantity ?? '')
  const scaled = num * factor
  if (scaled >= 10) return String(Math.round(scaled))
  const rounded = Number(scaled.toFixed(1))
  return Number.isInteger(rounded) ? String(rounded) : String(rounded)
}

function deduplicateRecipes(recipes) {
  const seenIds = new Set()
  const seenTitles = new Set()
  return recipes.filter((recipe) => {
    const idKey = String(recipe.id || '').trim().toLowerCase()
    const titleKey = String(recipe.title || '').trim().toLowerCase()
    if (!idKey || seenIds.has(idKey) || seenTitles.has(titleKey)) return false
    seenIds.add(idKey)
    seenTitles.add(titleKey)
    return true
  })
}

export function categorizeMatchBucket(missingCount) {
  if (missingCount === 0) return 'ready'
  if (missingCount <= 2) return 'almost'
  return 'explore'
}

function scoreAndEnrichRecipe(recipe, poolIngredients, requestedServings) {
  const recipeItems = recipe.ingredients || []
  const availableIngredients = []
  const missingIngredients = []

  for (const item of recipeItems) {
    const isAvailable = poolIngredients.some((selected) =>
      ingredientsMatch(selected, item.name),
    )
    if (isAvailable) {
      availableIngredients.push(item.name)
    } else {
      missingIngredients.push(item.name)
    }
  }

  const totalCount = recipeItems.length
  const matchPercentage =
    totalCount > 0 ? Math.round((availableIngredients.length / totalCount) * 100) : 0
  const missingCount = missingIngredients.length
  const matchBucket = categorizeMatchBucket(missingCount)

  return {
    ...recipe,
    servings: requestedServings || recipe.baseServings || 2,
    matchPercentage,
    availableIngredients,
    missingIngredients,
    availableCount: availableIngredients.length,
    missingCount,
    matchBucket, // 'ready' | 'almost' | 'explore'
  }
}

/**
 * Pure synchronous helper computing pantry-ranked recipes instantly
 * (used by Dashboard "Ready to Cook" and Cooking Assistant pantry hub).
 */
export function discoverPantryRecipes({
  ingredients = [],
  preferences = {},
  source = 'demo',
} = {}) {
  const cleanedPool = [
    ...new Set(ingredients.map((i) => String(typeof i === 'string' ? i : i?.name || '').trim()).filter(Boolean)),
  ]
  if (cleanedPool.length === 0) {
    return { ready: [], almost: [], explore: [], all: [], broadened: false }
  }

  const cuisine = preferences.cuisine || 'Any cuisine'
  const dietary = preferences.dietary || 'No preference'
  const cookingTime = preferences.cookingTime || 'any'
  const difficulty = preferences.difficulty || 'Any'
  const servings = Math.max(1, Math.min(12, Number(preferences.servings) || 2))
  const avoidList = Array.isArray(preferences.avoidIngredients)
    ? preferences.avoidIngredients
    : []

  const catalog = deduplicateRecipes(SAMPLE_RECIPES)

  const filtered = catalog.filter((recipe) => {
    const totalMinutes = (recipe.prepTimeMinutes || 0) + (recipe.cookTimeMinutes || 0)
    const okCuisine =
      cuisine === 'Any cuisine' || cuisine === 'Other' || recipe.cuisine === cuisine
    const okDietary =
      dietary === 'No preference' ||
      recipe.dietary === dietary ||
      (dietary === 'Vegetarian' && recipe.dietary === 'Vegan')
    const okTime = matchesCookingTime(totalMinutes, cookingTime)
    const okDifficulty = difficulty === 'Any' || recipe.difficulty === difficulty
    const hitsAvoided =
      avoidList.length > 0 &&
      (recipe.ingredients || []).some((ing) =>
        avoidList.some((avoid) => ingredientsMatch(avoid, ing.name)),
      )
    return okCuisine && okDietary && okTime && okDifficulty && !hitsAvoided
  })

  const broadened = filtered.length === 0
  const pool = broadened ? catalog : filtered

  const ranked = pool
    .map((recipe) =>
      scoreAndEnrichRecipe({ ...recipe, source }, cleanedPool, servings),
    )
    // Only keep recipes that actually match at least 1 ingredient from the pool (unless broadened)
    .filter((recipe) => broadened || recipe.availableCount > 0)
    .sort((a, b) => {
      // 1. Fully available ("ready") first, then fewest missing, then highest match %, then most used ingredients
      const rank = { ready: 0, almost: 1, explore: 2 }
      if (rank[a.matchBucket] !== rank[b.matchBucket]) {
        return rank[a.matchBucket] - rank[b.matchBucket]
      }
      if (a.missingCount !== b.missingCount) {
        return a.missingCount - b.missingCount
      }
      if (b.matchPercentage !== a.matchPercentage) {
        return b.matchPercentage - a.matchPercentage
      }
      return b.availableCount - a.availableCount
    })

  const deduped = deduplicateRecipes(ranked)

  return {
    ready: deduped.filter((r) => r.matchBucket === 'ready'),
    almost: deduped.filter((r) => r.matchBucket === 'almost'),
    explore: deduped.filter((r) => r.matchBucket === 'explore'),
    all: deduped,
    broadened,
  }
}

function normalizeApiRecipes(payload, selectedIngredients, requestedServings) {
  const list = Array.isArray(payload?.recipes)
    ? payload.recipes
    : Array.isArray(payload)
      ? payload
      : []

  return deduplicateRecipes(
    list.map((raw, index) => {
      const base = {
        id: raw.id || `api_recipe_${index + 1}`,
        title: raw.name || raw.title || 'Untitled Recipe',
        description: raw.description || '',
        cuisine: raw.cuisine || 'Continental',
        dietary: raw.diet || raw.dietary || 'No preference',
        difficulty: raw.difficulty || 'Easy',
        prepTimeMinutes: Number(raw.preparation_time ?? raw.prepTimeMinutes ?? 10),
        cookTimeMinutes: Number(raw.cooking_time ?? raw.cookTimeMinutes ?? 20),
        baseServings: Number(raw.servings ?? requestedServings ?? 2),
        image: raw.image || raw.imageUrl || null,
        ingredients: Array.isArray(raw.ingredients) ? raw.ingredients : [],
        steps: Array.isArray(raw.instructions)
          ? raw.instructions
          : Array.isArray(raw.steps)
            ? raw.steps
            : [],
        substitutions: Array.isArray(raw.substitutions) ? raw.substitutions : [],
        source: 'api',
      }
      const enriched = scoreAndEnrichRecipe(base, selectedIngredients, requestedServings)
      const missingIngredients = Array.isArray(raw.missing_ingredients)
        ? raw.missing_ingredients
        : enriched.missingIngredients
      const matchPercentage = Number.isFinite(raw.match_percentage)
        ? raw.match_percentage
        : enriched.matchPercentage
      return {
        ...enriched,
        matchPercentage,
        missingIngredients,
        missingCount: missingIngredients.length,
        matchBucket: categorizeMatchBucket(missingIngredients.length),
      }
    }),
  )
}

/**
 * Generate recipes using either the real Flask + Gemini endpoint (when configured)
 * or the intelligent subset-matching demo engine.
 */
export async function generateRecipes({
  ingredients = [],
  preferences = {},
  shuffle = false,
} = {}) {
  const cleanedIngredients = [
    ...new Set(ingredients.map((i) => String(i).trim()).filter(Boolean)),
  ]

  if (cleanedIngredients.length === 0) {
    throw new Error(
      'Your pantry is currently empty. Add ingredients in My Ingredients first to generate recipes.',
    )
  }

  const cuisine = preferences.cuisine || 'Any cuisine'
  const dietary = preferences.dietary || 'No preference'
  const cookingTime = preferences.cookingTime || 'any'
  const servings = Math.max(1, Math.min(12, Number(preferences.servings) || 2))

  // Path 1: Live Flask + Gemini API matching origin/main (31fbf57)
  if (isRecipeApiConfigured()) {
    const response = await apiClient.post(RECIPE_API_ENDPOINT, {
      ingredients: cleanedIngredients,
      cuisine: cuisine === 'Any cuisine' || cuisine === 'Other' ? 'Any' : cuisine,
      diet: dietary === 'No preference' ? 'Any' : dietary,
      max_time: mapTimeBucketToMaxMinutes(cookingTime),
      servings,
    })

    const apiRecipes = normalizeApiRecipes(response.data, cleanedIngredients, servings)
    return {
      recipes: apiRecipes,
      source: 'api',
      meta: {
        broadened: false,
        exactMatchCount: apiRecipes.length,
        totalCatalogSize: apiRecipes.length,
        readyCount: apiRecipes.filter((r) => r.matchBucket === 'ready').length,
        almostCount: apiRecipes.filter((r) => r.matchBucket === 'almost').length,
        exploreCount: apiRecipes.filter((r) => r.matchBucket === 'explore').length,
      },
    }
  }

  // Path 2: Pantry-aware subset discovery engine over sample recipes
  const delayMs = shuffle ? 600 : 800
  await new Promise((resolve) => window.setTimeout(resolve, delayMs))

  const discovery = discoverPantryRecipes({
    ingredients: cleanedIngredients,
    preferences,
    source: 'demo',
  })

  let ordered = discovery.all
  if (shuffle && ordered.length > 2) {
    const rotate = (list) => (list.length > 1 ? [...list.slice(1), list[0]] : list)
    ordered = [
      ...rotate(discovery.ready),
      ...rotate(discovery.almost),
      ...rotate(discovery.explore),
    ]
  }

  return {
    recipes: ordered,
    source: 'demo',
    meta: {
      broadened: discovery.broadened,
      exactMatchCount: discovery.broadened ? 0 : ordered.length,
      totalCatalogSize: SAMPLE_RECIPES.length,
      readyCount: discovery.ready.length,
      almostCount: discovery.almost.length,
      exploreCount: discovery.explore.length,
    },
  }
}
