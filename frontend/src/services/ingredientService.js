import apiClient, {
  getConfiguredUserId,
  hasAuthTokenProvider,
  isBackendConfigured,
} from './apiClient'

/**
 * Ingredient API service matching GitHub origin/main (commit 31fbf57)
 * backend/routes/ingredients.py:
 *
 * - GET    /api/ingredients           (Bearer or X-User-ID)
 * - POST   /api/ingredients           (Bearer or X-User-ID, body: { name, quantity, unit, category, expiry_date })
 * - PUT    /api/ingredients/:id       (Bearer or X-User-ID, partial body)
 * - DELETE /api/ingredients/:id       (Bearer or X-User-ID)
 * - POST   /api/ingredients/identify  (Bearer or X-User-ID, multipart/form-data field: "image")
 */

export function isIngredientsApiConfigured() {
  return Boolean(
    isBackendConfigured() && (hasAuthTokenProvider() || getConfiguredUserId()),
  )
}

export function fromApiIngredient(raw) {
  const imageUrl = raw.image_url || raw.imageUrl || null
  const imageDataUrl = raw.imageDataUrl || null
  let imageSource = raw.image_source || raw.imageSource || 'none'
  if (imageSource === 'none') {
    if (imageDataUrl) imageSource = 'upload'
    else if (imageUrl) imageSource = 'auto'
  }

  return {
    id: raw.id,
    name: raw.name || '',
    category: raw.category === 'Other' ? 'Others' : raw.category || 'Others',
    quantity: Number(raw.quantity) || 1,
    unit: raw.unit || 'pieces',
    expiryDate: raw.expiry_date || raw.expiryDate || '',
    imageUrl,
    imageDataUrl,
    imageName: raw.imageName || null,
    imageSource,
    createdAt: raw.created_at || raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updated_at || raw.updatedAt || new Date().toISOString(),
  }
}

/**
 * Only sends fields currently accepted by origin/main validate_ingredient_payload.
 * Future backend support for `image_url` and `image_source` is documented in the report.
 */
export function toApiIngredient(formValues) {
  return {
    name: String(formValues.name || '').trim(),
    quantity: Number(formValues.quantity),
    unit: String(formValues.unit || 'pieces').trim(),
    category: String(formValues.category || 'Others').trim(),
    expiry_date: formValues.expiryDate ? String(formValues.expiryDate).trim() : null,
  }
}

export async function fetchIngredientsApi() {
  const response = await apiClient.get('/api/ingredients')
  const list = Array.isArray(response.data?.data) ? response.data.data : []
  return list.map(fromApiIngredient)
}

export async function createIngredientApi(formValues) {
  const response = await apiClient.post('/api/ingredients', toApiIngredient(formValues))
  return fromApiIngredient(response.data?.data || {})
}

export async function updateIngredientApi(id, formValues) {
  const response = await apiClient.put(`/api/ingredients/${encodeURIComponent(id)}`, toApiIngredient(formValues))
  return fromApiIngredient(response.data?.data || {})
}

export async function deleteIngredientApi(id) {
  await apiClient.delete(`/api/ingredients/${encodeURIComponent(id)}`)
  return true
}

/**
 * Send an uploaded File object to Gemini image identification endpoint.
 * Returns [{ name, description, confidence? }] for user confirmation (does not auto-save).
 */
export async function identifyIngredientsImageApi(file) {
  const formData = new FormData()
  formData.append('image', file)
  const response = await apiClient.post('/api/ingredients/identify', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  const rawList = Array.isArray(response.data?.data?.ingredients)
    ? response.data.data.ingredients
    : []

  return rawList
    .filter((item) => item && typeof item.name === 'string' && item.name.trim())
    .map((item) => ({
      name: item.name.trim(),
      description: typeof item.description === 'string' ? item.description.trim() : '',
      // Only preserve confidence if the backend actually returned one (never invent a score)
      confidence:
        typeof item.confidence === 'number' && Number.isFinite(item.confidence)
          ? item.confidence
          : null,
    }))
}
