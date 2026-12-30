import apiClient, {
  getConfiguredUserId,
  hasAuthTokenProvider,
  isBackendConfigured,
} from './apiClient'
import { inferShoppingCategory } from '../utilities/shoppingHelpers'

/**
 * Smart Shopping List API service matching GitHub origin/main (commit 31fbf57)
 * backend/routes/shopping_list_routes.py:
 *
 * - POST   /api/shopping-list      (Bearer or X-User-ID)
 *     Body: { recipe_id?, recipe_ingredients: [{ name, quantity, unit }] }
 *     Resp: { success, recipe_id, added_items, updated_items, shopping_list }
 * - GET    /api/shopping-list      (Bearer or X-User-ID)
 *     Resp: { success, data: [...] }
 * - PATCH  /api/shopping-list/:id  (Bearer or X-User-ID)
 *     Body: { purchased: boolean }
 * - DELETE /api/shopping-list/:id  (Bearer or X-User-ID)
 */

export function isShoppingListApiConfigured() {
  return Boolean(
    isBackendConfigured() && (hasAuthTokenProvider() || getConfiguredUserId()),
  )
}

export function fromApiShoppingItem(raw) {
  return {
    id: raw.id,
    name: raw.name || '',
    category: raw.category || inferShoppingCategory(raw.name || ''),
    quantity: Number(raw.quantity) || 1,
    unit: raw.unit || 'pieces',
    notes: raw.note || raw.notes || '',
    estimatedPrice:
      typeof raw.estimated_price === 'number' ? raw.estimated_price : null,
    purchased: Boolean(raw.purchased),
    sources: Array.isArray(raw.recipe_ids) ? raw.recipe_ids : [],
    createdAt: raw.created_at || new Date().toISOString(),
    updatedAt: raw.updated_at || new Date().toISOString(),
  }
}

export async function fetchShoppingListApi() {
  const response = await apiClient.get('/api/shopping-list')
  const list = Array.isArray(response.data?.data) ? response.data.data : []
  return list.map(fromApiShoppingItem)
}

export async function generateShoppingListApi({ recipeId = null, recipeIngredients = [] }) {
  const response = await apiClient.post('/api/shopping-list', {
    ...(recipeId ? { recipe_id: String(recipeId) } : {}),
    recipe_ingredients: recipeIngredients.map((item) => ({
      name: String(item.name || '').trim(),
      quantity: Number(item.scaledQuantity ?? item.quantity) || 1,
      unit: String(item.unit || '').trim(),
    })),
  })
  return {
    addedItems: Array.isArray(response.data?.added_items)
      ? response.data.added_items.map(fromApiShoppingItem)
      : [],
    updatedItems: Array.isArray(response.data?.updated_items)
      ? response.data.updated_items.map(fromApiShoppingItem)
      : [],
    shoppingList: Array.isArray(response.data?.shopping_list)
      ? response.data.shopping_list.map(fromApiShoppingItem)
      : [],
  }
}

export async function updateShoppingItemPurchasedApi(itemId, purchased) {
  const response = await apiClient.patch(
    `/api/shopping-list/${encodeURIComponent(itemId)}`,
    { purchased: Boolean(purchased) },
  )
  return response.data?.data ? fromApiShoppingItem(response.data.data) : null
}

export async function deleteShoppingItemApi(itemId) {
  await apiClient.delete(`/api/shopping-list/${encodeURIComponent(itemId)}`)
  return true
}
