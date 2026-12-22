/**
 * Constants and defaults for User Profile, Cooking Preferences, and App Settings.
 * Stored locally in browser localStorage until authentication/backend APIs are ready.
 */

export const USER_PROFILE_STORAGE_KEY = 'srg_user_profile_v1'
export const USER_PREFERENCES_STORAGE_KEY = 'srg_user_preferences_v1'
export const APP_SETTINGS_STORAGE_KEY = 'srg_app_settings_v1'

export const PREFERRED_CUISINE_OPTIONS = [
  'Any cuisine',
  'Indian',
  'Italian',
  'Chinese',
  'Mexican',
  'Continental',
  'Other',
]

export const DIETARY_PREFERENCE_OPTIONS = [
  'No preference',
  'Vegetarian',
  'Vegan',
  'Eggetarian',
  'Non-vegetarian',
]

export const SKILL_LEVEL_OPTIONS = [
  {
    value: 'Beginner',
    label: 'Beginner',
    description: 'Simple steps and forgiving everyday dishes.',
  },
  {
    value: 'Intermediate',
    label: 'Intermediate',
    description: 'Comfortable balancing sauces, spices, and timing.',
  },
  {
    value: 'Advanced',
    label: 'Advanced',
    description: 'Enjoys multi-step techniques and layered flavours.',
  },
]

export const COOKING_STYLE_OPTIONS = [
  'Home-Style Comfort',
  'Quick Weeknight',
  'Healthy & Balanced',
  'Meal Prep',
  'Experimental Chef',
]

export const COOKING_TIME_PREFERENCE_OPTIONS = [
  { value: 'any', label: 'Any time' },
  { value: 'under-15', label: 'Under 15 minutes' },
  { value: '15-30', label: '15–30 minutes' },
  { value: '30-60', label: '30–60 minutes' },
  { value: 'over-60', label: 'Above 60 minutes' },
]

export const DEFAULT_USER_PROFILE = {
  name: 'Guest Chef',
  bio: '',
  cookingStyle: 'Home-Style Comfort',
  avatarDataUrl: null,
  avatarName: null,
}

export const DEFAULT_USER_PREFERENCES = {
  cuisine: 'Any cuisine',
  dietary: 'No preference',
  skillLevel: 'Beginner',
  cookingTime: 'any',
  servings: 2,
  favouriteIngredients: [],
  avoidIngredients: [],
  allergies: [],
}

export const DEFAULT_APP_SETTINGS = {
  theme: 'light', // 'light' | 'dark'
  expiryReminders: true,
  timerChime: true,
}

export function getInitials(name) {
  const parts = String(name || 'Guest Chef')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (parts.length === 0) return 'GC'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}
