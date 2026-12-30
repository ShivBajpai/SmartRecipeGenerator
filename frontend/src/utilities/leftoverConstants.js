/**
 * Constants and starter records for the Leftover Food Manager module.
 * Kept separate from API services so localStorage can later swap cleanly
 * to Flask backend endpoints.
 */

export const LEFTOVER_STORAGE_KEY = 'srg_leftover_items_v1'

export const LEFTOVER_CATEGORIES = [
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
    id: 'Cooked Food',
    label: 'Cooked Food',
    icon: 'leftovers',
    badgeClass: 'bg-[#faefea] text-[#9e4727] border-[#9e4727]/15',
    surfaceClass: 'bg-[#f9eee9] text-[#9e4727]',
    dotClass: 'bg-[#b35431]',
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

export const LEFTOVER_CATEGORY_LOOKUP = Object.fromEntries(
  LEFTOVER_CATEGORIES.map((category) => [category.id, category]),
)

export const LEFTOVER_UNITS = [
  { value: 'g', label: 'Grams (g)' },
  { value: 'kg', label: 'Kilograms (kg)' },
  { value: 'pieces', label: 'Pieces' },
  { value: 'cups', label: 'Cups' },
  { value: 'bowls', label: 'Bowls' },
  { value: 'slices', label: 'Slices' },
  { value: 'servings', label: 'Servings' },
  { value: 'ml', label: 'Millilitres (ml)' },
  { value: 'tbsp', label: 'Tablespoons (tbsp)' },
  { value: 'pack', label: 'Pack' },
]

export const LEFTOVER_STATUS_OPTIONS = [
  { value: 'All', label: 'All statuses' },
  { value: 'fresh', label: 'Freshly Added' },
  { value: 'soon', label: 'Use Soon' },
  { value: 'passed', label: 'Date Passed' },
]

export const LEFTOVER_SORT_OPTIONS = [
  { value: 'recent', label: 'Recently added' },
  { value: 'use-by-asc', label: 'Earliest use-by date' },
  { value: 'name-asc', label: 'Name (A – Z)' },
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
 * Starter leftover items seeded only when localStorage is completely empty,
 * demonstrating Freshly Added, Use Soon, and Date Passed states honestly.
 */
export function createInitialSampleLeftovers() {
  const now = new Date()
  return [
    {
      id: 'leftover_sample_rice',
      name: 'Cooked Basmati Rice',
      category: 'Cooked Food',
      quantity: 2,
      unit: 'bowls',
      dateStored: offsetDateIso(-1),
      useByDate: offsetDateIso(1),
      notes: 'Stored in an airtight glass container after dinner.',
      imageDataUrl: null,
      imageName: null,
      createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 18).toISOString(),
      updatedAt: new Date(now.getTime() - 1000 * 60 * 60 * 18).toISOString(),
    },
    {
      id: 'leftover_sample_spinach',
      name: 'Half-Bunch Fresh Spinach',
      category: 'Vegetables',
      quantity: 120,
      unit: 'g',
      dateStored: offsetDateIso(0),
      useByDate: offsetDateIso(4),
      notes: 'Wrapped in a damp kitchen towel in the crisper drawer.',
      imageDataUrl: null,
      imageName: null,
      createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 4).toISOString(),
      updatedAt: new Date(now.getTime() - 1000 * 60 * 60 * 4).toISOString(),
    },
    {
      id: 'leftover_sample_tomatoes',
      name: 'Simmered Tomato Sauce',
      category: 'Cooked Food',
      quantity: 1,
      unit: 'cups',
      dateStored: offsetDateIso(0),
      useByDate: '',
      notes: 'Leftover Roma tomato base with light garlic.',
      imageDataUrl: null,
      imageName: null,
      createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 2).toISOString(),
      updatedAt: new Date(now.getTime() - 1000 * 60 * 60 * 2).toISOString(),
    },
    {
      id: 'leftover_sample_sourdough',
      name: 'Sourdough Bread Slices',
      category: 'Bakery',
      quantity: 3,
      unit: 'slices',
      dateStored: offsetDateIso(-3),
      useByDate: offsetDateIso(-1),
      notes: 'Kept sealed in bread bag; inspect texture before toasting.',
      imageDataUrl: null,
      imageName: null,
      createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 48).toISOString(),
      updatedAt: new Date(now.getTime() - 1000 * 60 * 60 * 48).toISOString(),
    },
  ]
}
