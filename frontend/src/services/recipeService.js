import apiClient, { isBackendConfigured } from './apiClient'
import { SAMPLE_RECIPES } from '../utilities/sampleRecipesData'

/**
 * Real Flask + Gemini endpoint contract inspected on origin/backend-ai
 * (backend/routes/recipe_routes.py):
 *   POST /api/recipes/generate
 *   Body:     { ingredients: string[], cuisine: string, diet: string, max_time: int, servings: int }
 *   Response: { success: true, recipes: [{ id, name, description, cuisine, preparation_time,
 *               cooking_time, difficulty, servings, ingredients, missing_ingredients,
 *               instructions, substitutions, match_percentage }] }
 *
 * Do NOT place Gemini API keys or other secret credentials in frontend code.
 * Enable by setting VITE_API_BASE_URL in frontend/.env once backend PRs are merged.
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

/**
 * Normalize ingredient names for tolerant pantry matching (handles plurals and casing).
 */
function normalizeIngredientName(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
}

function ingredientsMatch(selectedRaw, recipeIngredientRaw) {
  const selected = normalizeIngredientName(selectedRaw)
  const target = normalizeIngredientName(recipeIngredientRaw)
  if (!selected || !target) return false
  if (selected === target) return true
  if (target.includes(selected) || selected.includes(target)) return true

  // Token-level overlap for phrases like "Fresh Spinach" vs "Spinach"
  const selectedTokens = selected.split(' ').filter((token) => token.length >= 3)
  const targetTokens = target.split(' ').filter((token) => token.length >= 3)
  return selectedTokens.some((tok) =>
    targetTokens.some((t) => t === tok || t.startsWith(tok) || tok.startsWith(t)),
  )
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

function scoreAndEnrichRecipe(recipe, selectedIngredients, requestedServings) {
  const recipeItems = recipe.ingredients || []
  const availableIngredients = []
  const missingIngredients = []

  for (const item of recipeItems) {
    const isAvailable = selectedIngredients.some((selected) =>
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

  return {
    ...recipe,
    servings: requestedServings || recipe.baseServings || 2,
    matchPercentage,
    availableIngredients,
    missingIngredients,
  }
}

/**
 * Adapter stub to normalize a future backend JSON response into the shape
 * expected by RecipeCard and RecipeDetailModal.
 */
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
      // Preserve backend-calculated match_percentage and missing_ingredients when provided
      return {
        ...enriched,
        matchPercentage: Number.isFinite(raw.match_percentage)
          ? raw.match_percentage
          : enriched.matchPercentage,
        missingIngredients: Array.isArray(raw.missing_ingredients)
          ? raw.missing_ingredients
          : enriched.missingIngredients,
      }
    }),
  )
}

/**
 * Generate recipes using either the live backend endpoint (when configured)
 * or the separated local demonstration catalog.
 */
export async function generateRecipes({
  ingredients = [],
  preferences = {},
  shuffle = false,
} = {}) {
  const cleanedIngredients = [...new Set(ingredients.map((i) => String(i).trim()).filter(Boolean))]

  if (cleanedIngredients.length === 0) {
    throw new Error('Please select at least one ingredient to generate recipes.')
  }

  const cuisine = preferences.cuisine || 'Any cuisine'
  const dietary = preferences.dietary || 'No preference'
  const cookingTime = preferences.cookingTime || 'any'
  const difficulty = preferences.difficulty || 'Any'
  const servings = Math.max(1, Math.min(12, Number(preferences.servings) || 2))

  // Path 1: Real Flask + Gemini backend API matching origin/backend-ai schema
  if (isRecipeApiConfigured()) {
    const response = await apiClient.post(RECIPE_API_ENDPOINT, {
      ingredients: cleanedIngredients,
      cuisine: cuisine === 'Any cuisine' ? 'Any' : cuisine,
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
      },
    }
  }

  // Path 2: Frontend demonstration mode using separated sample recipe data
  const delayMs = shuffle ? 750 : 950
  await new Promise((resolve) => window.setTimeout(resolve, delayMs))

  const uniqueCatalog = deduplicateRecipes(SAMPLE_RECIPES)

  const exactMatches = uniqueCatalog.filter((recipe) => {
    const totalMinutes = (recipe.prepTimeMinutes || 0) + (recipe.cookTimeMinutes || 0)
    const okCuisine = cuisine === 'Any cuisine' || recipe.cuisine === cuisine
    const okDietary =
      dietary === 'No preference' ||
      recipe.dietary === dietary ||
      // Vegan dishes also satisfy Vegetarian preference honestly
      (dietary === 'Vegetarian' && recipe.dietary === 'Vegan')
    const okTime = matchesCookingTime(totalMinutes, cookingTime)
    const okDifficulty = difficulty === 'Any' || recipe.difficulty === difficulty
    return okCuisine && okDietary && okTime && okDifficulty
  })

  const broadened = exactMatches.length === 0
  const candidatePool = broadened ? uniqueCatalog : exactMatches

  const enriched = candidatePool
    .map((recipe) =>
      scoreAndEnrichRecipe(
        { ...recipe, source: 'demo' },
        cleanedIngredients,
        servings,
      ),
    )
    .sort((a, b) => {
      if (b.matchPercentage !== a.matchPercentage) {
        return b.matchPercentage - a.matchPercentage
      }
      return b.availableIngredients.length - a.availableIngredients.length
    })

  // Optional gentle reorder when user clicks Regenerate so results feel fresh
  let finalRecipes = broadened ? enriched.slice(0, 6) : enriched
  if (shuffle && finalRecipes.length > 2) {
    const [first, ...rest] = finalRecipes
    finalRecipes = [...rest.slice(0, 1), first, ...rest.slice(1)]
  }

  return {
    recipes: deduplicateRecipes(finalRecipes),
    source: 'demo',
    meta: {
      broadened,
      exactMatchCount: exactMatches.length,
      totalCatalogSize: uniqueCatalog.length,
    },
  }
}
