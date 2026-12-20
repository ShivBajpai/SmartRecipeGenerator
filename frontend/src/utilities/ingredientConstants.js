/**
 * Constants and frontend-only starter records for the Smart Ingredient Management module.
 *
 * Keeping these constants separate from src/services/apiClient.js makes it easy
 * to swap localStorage persistence with real backend API calls later.
 */

export const INGREDIENT_STORAGE_KEY = 'srg_kitchen_ingredients_v1'

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const ALLOWED_IMAGE_LABEL = 'JPG, PNG, or WebP'
export const MAX_IMAGE_SIZE_BYTES = 2 * 1024 * 1024 // 2 MB

export const INGREDIENT_CATEGORIES = [
  {
    id: 'Vegetables',
    label: 'Vegetables',
    icon: 'ingredients',
    badgeClass: 'bg-sage-light text-sage-dark border-sage/15',
    surfaceClass: 'bg-[#eef4ee] text-sage-dark',
    dotClass: 'bg-sage',
  },
  {
    id: 'Fruits',
    label: 'Fruits',
    icon: 'fruit',
    badgeClass: 'bg-apricot-light text-apricot-dark border-apricot/15',
    surfaceClass: 'bg-[#fcf2eb] text-apricot-dark',
    dotClass: 'bg-apricot',
  },
  {
    id: 'Dairy',
    label: 'Dairy',
    icon: 'dairy',
    badgeClass: 'bg-[#f1f4f6] text-[#3d5463] border-[#3d5463]/15',
    surfaceClass: 'bg-[#f1f4f6] text-[#3d5463]',
    dotClass: 'bg-[#4f6d80]',
  },
  {
    id: 'Grains',
    label: 'Grains',
    icon: 'grain',
    badgeClass: 'bg-amber-light text-amber border-amber/15',
    surfaceClass: 'bg-[#faf4e8] text-amber',
    dotClass: 'bg-amber',
  },
  {
    id: 'Spices',
    label: 'Spices',
    icon: 'spice',
    badgeClass: 'bg-[#faefea] text-[#9e4727] border-[#9e4727]/15',
    surfaceClass: 'bg-[#f9eee9] text-[#9e4727]',
    dotClass: 'bg-[#b35431]',
  },
  {
    id: 'Meat & Seafood',
    label: 'Meat & Seafood',
    icon: 'meat',
    badgeClass: 'bg-[#f9eeee] text-[#8f4242] border-[#8f4242]/15',
    surfaceClass: 'bg-[#f7eded] text-[#8f4242]',
    dotClass: 'bg-[#a44c4c]',
  },
  {
    id: 'Bakery',
    label: 'Bakery',
    icon: 'bakery',
    badgeClass: 'bg-[#f8f1e7] text-[#7c5328] border-[#7c5328]/15',
    surfaceClass: 'bg-[#f7f0e6] text-[#7c5328]',
    dotClass: 'bg-[#8d5e2f]',
  },
  {
    id: 'Others',
    label: 'Others',
    icon: 'pantry',
    badgeClass: 'bg-cream-dark text-ink-muted border-sand-strong/50',
    surfaceClass: 'bg-cream-dark text-ink-muted',
    dotClass: 'bg-ink-subtle',
  },
]

export const CATEGORY_LOOKUP = Object.fromEntries(
  INGREDIENT_CATEGORIES.map((category) => [category.id, category]),
)

export const INGREDIENT_UNITS = [
  { value: 'g', label: 'Grams (g)' },
  { value: 'kg', label: 'Kilograms (kg)' },
  { value: 'ml', label: 'Millilitres (ml)' },
  { value: 'litre', label: 'Litres (litre)' },
  { value: 'pieces', label: 'Pieces' },
  { value: 'cups', label: 'Cups' },
  { value: 'tbsp', label: 'Tablespoons (tbsp)' },
  { value: 'tsp', label: 'Teaspoons (tsp)' },
  { value: 'bunch', label: 'Bunch' },
  { value: 'pack', label: 'Pack' },
]

export const SORT_OPTIONS = [
  { value: 'name-asc', label: 'Name (A – Z)' },
  { value: 'name-desc', label: 'Name (Z – A)' },
  { value: 'expiry-asc', label: 'Expiry date (soonest)' },
  { value: 'recent', label: 'Recently added' },
]

function offsetDateIso(daysFromToday) {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() + daysFromToday)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Starter inventory seeded only the first time localStorage is empty.
 * Shape matches the future backend payload (replace imageDataUrl with imageUrl server-side).
 */
export function createInitialSampleIngredients() {
  const now = new Date().toISOString()

  return [
    {
      id: 'ing_sample_spinach',
      name: 'Fresh Spinach',
      category: 'Vegetables',
      quantity: 250,
      unit: 'g',
      expiryDate: offsetDateIso(2),
      imageDataUrl: null,
      imageName: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'ing_sample_tomatoes',
      name: 'Roma Tomatoes',
      category: 'Vegetables',
      quantity: 6,
      unit: 'pieces',
      expiryDate: offsetDateIso(5),
      imageDataUrl: null,
      imageName: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'ing_sample_milk',
      name: 'Whole Milk',
      category: 'Dairy',
      quantity: 1,
      unit: 'litre',
      expiryDate: offsetDateIso(3),
      imageDataUrl: null,
      imageName: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'ing_sample_rice',
      name: 'Basmati Rice',
      category: 'Grains',
      quantity: 1.5,
      unit: 'kg',
      expiryDate: '',
      imageDataUrl: null,
      imageName: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'ing_sample_sourdough',
      name: 'Sourdough Bread',
      category: 'Bakery',
      quantity: 1,
      unit: 'pack',
      expiryDate: offsetDateIso(1),
      imageDataUrl: null,
      imageName: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'ing_sample_turmeric',
      name: 'Turmeric Powder',
      category: 'Spices',
      quantity: 100,
      unit: 'g',
      expiryDate: offsetDateIso(90),
      imageDataUrl: null,
      imageName: null,
      createdAt: now,
      updatedAt: now,
    },
  ]
}
