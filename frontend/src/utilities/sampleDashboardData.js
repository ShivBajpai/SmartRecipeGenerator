/**
 * Frontend-only sample data for the Dashboard UI preview.
 *
 * IMPORTANT:
 * This file is intentionally kept separate from src/services/apiClient.js
 * so it can be cleanly replaced once the Flask backend APIs are connected.
 */

export const SAMPLE_USER_PROFILE = {
  name: 'Guest Chef',
  initials: 'GC',
  role: 'Kitchen Workspace',
}

export const SAMPLE_DASHBOARD_SUMMARY = [
  {
    id: 'ingredients',
    label: 'Ingredients Ready',
    value: 0,
    caption: 'No items added yet',
    path: '/ingredients',
    icon: 'ingredients',
    accent: 'sage',
  },
  {
    id: 'saved-recipes',
    label: 'Saved Recipes',
    value: 0,
    caption: 'Bookmark dishes you love',
    path: '/favourites',
    icon: 'favourites',
    accent: 'apricot',
  },
  {
    id: 'shopping-items',
    label: 'Shopping List Items',
    value: 0,
    caption: 'All stocked up for now',
    path: '/shopping-list',
    icon: 'shoppingList',
    accent: 'sage',
  },
]

/**
 * Kept empty by default so the Dashboard clearly demonstrates the
 * empty state when a user has not viewed any recipes yet.
 */
export const SAMPLE_RECENTLY_VIEWED_RECIPES = []
