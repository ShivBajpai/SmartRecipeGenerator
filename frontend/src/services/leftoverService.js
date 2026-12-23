import apiClient, {
  getConfiguredUserId,
  hasAuthTokenProvider,
  isBackendConfigured,
} from './apiClient'

/**
 * Leftover Food Manager API service matching GitHub origin/main (commit 31fbf57)
 * backend/routes/leftover_routes.py:
 *
 * - POST   /api/leftovers           (Bearer or X-User-ID)
 * - GET    /api/leftovers           (Bearer or X-User-ID)
 * - PUT    /api/leftovers/:id       (Bearer or X-User-ID)
 * - DELETE /api/leftovers/:id       (Bearer or X-User-ID)
 * - POST   /api/leftovers/recommend (Bearer or X-User-ID, { cuisine, diet, max_time })
 *
 * Backend fields validated by validate_leftover_payload:
 * { name, quantity, unit?, expiry_date? }
 */

export function isLeftoversApiConfigured() {
  return Boolean(
    isBackendConfigured() && (hasAuthTokenProvider() || getConfiguredUserId()),
  )
}

export function fromApiLeftover(raw) {
  return {
    id: raw.id,
    name: raw.name || '',
    category: raw.category || 'Cooked Food',
    quantity: Number(raw.quantity) || 1,
    unit: raw.unit || 'servings',
    dateStored: raw.created_at ? String(raw.created_at).slice(0, 10) : '',
    useByDate: raw.expiry_date || '',
    notes: raw.notes || '',
    expiryStatus: raw.expiry_status || null,
    daysRemaining:
      typeof raw.days_remaining === 'number' ? raw.days_remaining : null,
    imageDataUrl: null,
    imageName: null,
    createdAt: raw.created_at || new Date().toISOString(),
    updatedAt: raw.updated_at || new Date().toISOString(),
  }
}

export function toApiLeftover(formValues) {
  return {
    name: String(formValues.name || '').trim(),
    quantity: Number(formValues.quantity),
    unit: String(formValues.unit || 'servings').trim(),
    expiry_date: formValues.useByDate ? String(formValues.useByDate).trim() : null,
  }
}

export async function fetchLeftoversApi() {
  const response = await apiClient.get('/api/leftovers')
  const items = Array.isArray(response.data?.data) ? response.data.data : []
  return {
    items: items.map(fromApiLeftover),
    expiringItems: Array.isArray(response.data?.expiring_items)
      ? response.data.expiring_items.map(fromApiLeftover)
      : [],
    foodSafetyNote: response.data?.food_safety_note || '',
  }
}

export async function createLeftoverApi(formValues) {
  const response = await apiClient.post('/api/leftovers', toApiLeftover(formValues))
  return fromApiLeftover(response.data?.data || {})
}

export async function updateLeftoverApi(id, formValues) {
  const response = await apiClient.put(
    `/api/leftovers/${encodeURIComponent(id)}`,
    toApiLeftover(formValues),
  )
  return fromApiLeftover(response.data?.data || {})
}

export async function deleteLeftoverApi(id) {
  await apiClient.delete(`/api/leftovers/${encodeURIComponent(id)}`)
  return true
}

export async function recommendLeftoverRecipesApi({
  cuisine = 'Any',
  diet = 'Any',
  maxTime = 30,
} = {}) {
  const response = await apiClient.post('/api/leftovers/recommend', {
    cuisine,
    diet,
    max_time: Math.max(1, Math.round(Number(maxTime) || 30)),
  })
  const rawRecipes = Array.isArray(response.data?.recipes)
    ? response.data.recipes
    : []

  return {
    prioritizedLeftovers: Array.isArray(response.data?.prioritized_leftovers)
      ? response.data.prioritized_leftovers.map(fromApiLeftover)
      : [],
    foodSafetyNote: response.data?.food_safety_note || '',
    recipes: rawRecipes.map((raw, idx) => {
      const ings = Array.isArray(raw.ingredients) ? raw.ingredients : []
      const missing = Array.isArray(raw.missing_ingredients)
        ? raw.missing_ingredients
        : []
      const missingSet = new Set(missing.map((m) => String(m).toLowerCase()))
      const available = ings
        .map((i) => i.name)
        .filter((n) => n && !missingSet.has(String(n).toLowerCase()))
      const matchPercentage =
        ings.length > 0 ? Math.round((available.length / ings.length) * 100) : 0

      return {
        id: `leftover_api_${idx + 1}_${String(raw.name || 'recipe').toLowerCase().replace(/\s+/g, '_')}`,
        title: raw.name || 'Leftover Recipe Idea',
        description: 'Recommended using your soonest-expiring leftovers.',
        cuisine: cuisine === 'Any' ? 'Continental' : cuisine,
        dietary: diet === 'Any' ? 'No preference' : diet,
        difficulty: 'Easy',
        prepTimeMinutes: 10,
        cookTimeMinutes: Number(raw.cooking_time) || maxTime,
        baseServings: 2,
        servings: 2,
        image: null,
        ingredients: ings,
        steps: Array.isArray(raw.instructions) ? raw.instructions : [],
        availableIngredients: available,
        missingIngredients: missing,
        matchPercentage,
        source: 'api',
        fromLeftovers: true,
      }
    }),
  }
}
