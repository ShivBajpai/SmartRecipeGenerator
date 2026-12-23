import apiClient, {
  hasAuthTokenProvider,
  isBackendConfigured,
} from './apiClient'

/**
 * Dashboard, Favourites, Cooking History & Preferences API service matching
 * GitHub origin/main (commit 31fbf57) backend/routes/dashboard_routes.py.
 *
 * IMPORTANT: All endpoints below use @require_auth on Flask and STRICTLY require
 * a verified Firebase ID token via `Authorization: Bearer <FIREBASE_ID_TOKEN>`.
 * They will remain inactive until Firebase client sign-in supplies a token
 * via `setAuthTokenProvider(...)` in apiClient.js.
 */

export function isDashboardApiReady() {
  return Boolean(isBackendConfigured() && hasAuthTokenProvider())
}

export function toApiRecipeRecord(recipe) {
  return {
    recipe_id: String(recipe.id || recipe.recipe_id || ''),
    name: String(recipe.title || recipe.name || '').trim(),
    description: String(recipe.description || ''),
    cuisine: String(recipe.cuisine || ''),
    difficulty: String(recipe.difficulty || ''),
    preparation_time: Number(recipe.prepTimeMinutes ?? recipe.preparation_time ?? 0),
    cooking_time: Number(recipe.cookTimeMinutes ?? recipe.cooking_time ?? 0),
    servings: Number(recipe.servings ?? recipe.baseServings ?? 2),
    match_percentage: Number(recipe.matchPercentage ?? recipe.match_percentage ?? 0),
    ingredients: Array.isArray(recipe.ingredients) ? recipe.ingredients : [],
    missing_ingredients: Array.isArray(recipe.missingIngredients)
      ? recipe.missingIngredients
      : Array.isArray(recipe.missing_ingredients)
        ? recipe.missing_ingredients
        : [],
    instructions: Array.isArray(recipe.steps)
      ? recipe.steps
      : Array.isArray(recipe.instructions)
        ? recipe.instructions
        : [],
    substitutions: Array.isArray(recipe.substitutions) ? recipe.substitutions : [],
  }
}

export function toApiPreferences(preferences) {
  const timeMap = {
    'under-15': 15,
    '15-30': 30,
    '30-60': 60,
    'over-60': 120,
    any: 45,
  }
  return {
    dietary_preference:
      preferences.dietary === 'No preference' ? 'Any' : preferences.dietary,
    preferred_cuisine:
      preferences.cuisine === 'Any cuisine' ? 'Any' : preferences.cuisine,
    default_servings: Math.max(1, Math.round(Number(preferences.servings) || 2)),
    max_cooking_time: timeMap[preferences.cookingTime] || 45,
  }
}

export async function fetchDashboardApi() {
  const response = await apiClient.get('/api/dashboard')
  return response.data
}

export async function fetchFavouritesApi() {
  const response = await apiClient.get('/api/favourites')
  return Array.isArray(response.data?.data) ? response.data.data : []
}

export async function addFavouriteApi(recipe) {
  const response = await apiClient.post('/api/favourites', toApiRecipeRecord(recipe))
  return response.data?.data || null
}

export async function deleteFavouriteApi(favouriteId) {
  await apiClient.delete(`/api/favourites/${encodeURIComponent(favouriteId)}`)
  return true
}

export async function fetchHistoryApi() {
  const response = await apiClient.get('/api/history')
  return Array.isArray(response.data?.data) ? response.data.data : []
}

export async function saveHistoryApi(recipe, cookedAt = new Date().toISOString()) {
  const response = await apiClient.post('/api/history', {
    ...toApiRecipeRecord(recipe),
    cooked_at: cookedAt,
  })
  return response.data?.data || null
}

export async function fetchPreferencesApi() {
  const response = await apiClient.get('/api/preferences')
  return response.data?.data || null
}

export async function updatePreferencesApi(preferences) {
  const response = await apiClient.put('/api/preferences', toApiPreferences(preferences))
  return response.data?.data || null
}
