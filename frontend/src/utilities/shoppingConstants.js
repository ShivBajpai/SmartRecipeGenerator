/**
 * Constants for the Smart Shopping List module.
 * Kept separate from src/services/apiClient.js so localStorage persistence
 * can be swapped with Flask backend API calls later without touching the UI.
 */

export const SHOPPING_STORAGE_KEY = 'srg_shopping_list_v1'
export const CURRENCY_SYMBOL = '₹'

export const SHOPPING_CATEGORIES = [
  {
    id: 'Vegetables',
    label: 'Vegetables',
    badgeClass: 'bg-sage-light text-sage-dark border-sage/15',
    dotClass: 'bg-sage',
  },
  {
    id: 'Fruits',
    label: 'Fruits',
    badgeClass: 'bg-apricot-light text-apricot-dark border-apricot/15',
    dotClass: 'bg-apricot',
  },
  {
    id: 'Dairy',
    label: 'Dairy',
    badgeClass: 'bg-[#f1f4f6] text-[#3d5463] border-[#3d5463]/15',
    dotClass: 'bg-[#4f6d80]',
  },
  {
    id: 'Grains',
    label: 'Grains',
    badgeClass: 'bg-amber-light text-amber border-amber/15',
    dotClass: 'bg-amber',
  },
  {
    id: 'Spices',
    label: 'Spices',
    badgeClass: 'bg-[#faefea] text-[#9e4727] border-[#9e4727]/15',
    dotClass: 'bg-[#b35431]',
  },
  {
    id: 'Meat & Seafood',
    label: 'Meat & Seafood',
    badgeClass: 'bg-[#f9eeee] text-[#8f4242] border-[#8f4242]/15',
    dotClass: 'bg-[#a44c4c]',
  },
  {
    id: 'Bakery',
    label: 'Bakery',
    badgeClass: 'bg-[#f8f1e7] text-[#7c5328] border-[#7c5328]/15',
    dotClass: 'bg-[#8d5e2f]',
  },
  {
    id: 'Beverages',
    label: 'Beverages',
    badgeClass: 'bg-[#edf3f5] text-[#2f5d6b] border-[#2f5d6b]/15',
    dotClass: 'bg-[#3d7384]',
  },
  {
    id: 'Household',
    label: 'Household',
    badgeClass: 'bg-[#f2f1f5] text-[#534f66] border-[#534f66]/15',
    dotClass: 'bg-[#6b6682]',
  },
  {
    id: 'Others',
    label: 'Others',
    badgeClass: 'bg-cream-dark text-ink-muted border-sand-strong/50',
    dotClass: 'bg-ink-subtle',
  },
]

export const SHOPPING_CATEGORY_LOOKUP = Object.fromEntries(
  SHOPPING_CATEGORIES.map((category) => [category.id, category]),
)

export const SHOPPING_UNITS = [
  { value: 'g', label: 'Grams (g)' },
  { value: 'kg', label: 'Kilograms (kg)' },
  { value: 'ml', label: 'Millilitres (ml)' },
  { value: 'litre', label: 'Litres (litre)' },
  { value: 'pieces', label: 'Pieces' },
  { value: 'cups', label: 'Cups' },
  { value: 'tbsp', label: 'Tablespoons (tbsp)' },
  { value: 'tsp', label: 'Teaspoons (tsp)' },
  { value: 'cloves', label: 'Cloves' },
  { value: 'stalks', label: 'Stalks' },
  { value: 'slices', label: 'Slices' },
  { value: 'bunch', label: 'Bunch' },
  { value: 'pack', label: 'Pack' },
  { value: 'bottle', label: 'Bottle' },
  { value: 'box', label: 'Box' },
]

export const SHOPPING_STATUS_OPTIONS = [
  { value: 'All', label: 'All statuses' },
  { value: 'pending', label: 'To Buy' },
  { value: 'purchased', label: 'Purchased' },
]

export const SHOPPING_SORT_OPTIONS = [
  { value: 'name-asc', label: 'Alphabetical (A – Z)' },
  { value: 'category', label: 'By Category' },
  { value: 'recent', label: 'Recently added' },
]
