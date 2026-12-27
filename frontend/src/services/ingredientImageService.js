/**
 * Automatic Ingredient Image Retrieval & Category Suggestion Service.
 *
 * Current backend status (origin/main 31fbf57):
 *   - No backend ingredient-image-search endpoint exists yet.
 *   - This service fetches real, watermark-free isolated ingredient photographs
 *     directly from TheMealDB's public keyless CORS-enabled ingredient library:
 *       Index:  https://www.themealdb.com/api/json/v1/1/list.php?i=list
 *       Images: https://www.themealdb.com/images/ingredients/{Name}-Medium.png
 *   - To move image lookup behind the Flask backend later, replace
 *     `fetchIngredientImageByName` with a call to your backend route without
 *     changing any component.
 *
 * Matching rules:
 *   - Distinguishes between similar culinary items (e.g. green chilli vs bell pepper,
 *     coriander leaves vs seeds, spring onion vs regular onion, fresh vs ground ginger).
 *   - Never falls back to a random category photograph; returns `null` when no
 *     reliable match exists so the UI shows a clean category-specific placeholder.
 */

const THEMEALDB_LIST_URL = 'https://www.themealdb.com/api/json/v1/1/list.php?i=list'
const THEMEALDB_IMAGE_BASE = 'https://www.themealdb.com/images/ingredients'

export const IMAGE_PROVIDER_NAME = 'TheMealDB Ingredient Library'
export const IMAGE_PROVIDER_URL = 'https://www.themealdb.com/'

// Session-level caches so we never hammer the API on repeat lookups or keystrokes
let catalogPromise = null
let catalogCache = null
const imageMatchCache = new Map()

function cleanName(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

// Strip non-identifying freshness/prep adjectives when matching canonical names
const STRIP_QUALIFIERS = [
  'fresh',
  'organic',
  'raw',
  'ripe',
  'whole',
  'large',
  'small',
  'medium',
  'chopped',
  'diced',
  'sliced',
  'minced',
  'crushed',
  'peeled',
  'roma',
  'baby',
  'desi',
  'indian',
]

function stripQualifiers(cleaned) {
  const words = cleaned.split(' ').filter(Boolean)
  const filtered = words.filter((w) => !STRIP_QUALIFIERS.includes(w))
  return filtered.length > 0 ? filtered.join(' ') : cleaned
}

/**
 * Exact alias map targeting verified TheMealDB ingredient names.
 * Carefully keeps distinct ingredients separate!
 */
const EXACT_ALIAS_MAP = new Map([
  // Potatoes (keep sweet potato separate)
  ['potato', 'Potatoes'],
  ['potatoes', 'Potatoes'],
  ['aloo', 'Potatoes'],
  ['alu', 'Potatoes'],
  ['sweet potato', 'Sweet Potatoes'],
  ['sweet potatoes', 'Sweet Potatoes'],
  ['shakarkandi', 'Sweet Potatoes'],

  // Onions (keep spring onion separate from regular onion)
  ['onion', 'Onion'],
  ['onions', 'Onion'],
  ['pyaz', 'Onion'],
  ['red onion', 'Red Onions'],
  ['red onions', 'Red Onions'],
  ['spring onion', 'Spring Onions'],
  ['spring onions', 'Spring Onions'],
  ['green onion', 'Spring Onions'],
  ['green onions', 'Spring Onions'],
  ['scallion', 'Spring Onions'],
  ['scallions', 'Spring Onions'],
  ['hara pyaz', 'Spring Onions'],

  // Tomatoes
  ['tomato', 'Tomato'],
  ['tomatoes', 'Tomato'],
  ['roma tomato', 'Plum Tomatoes'],
  ['roma tomatoes', 'Plum Tomatoes'],
  ['tamatar', 'Tomato'],
  ['cherry tomato', 'Cherry Tomatoes'],
  ['cherry tomatoes', 'Cherry Tomatoes'],

  // Chilli vs Bell Pepper (STRICTLY SEPARATE)
  ['green chilli', 'Green Chilli'],
  ['green chili', 'Green Chilli'],
  ['green chillies', 'Green Chilli'],
  ['green chilies', 'Green Chilli'],
  ['hari mirch', 'Green Chilli'],
  ['red chilli', 'Red Chilli'],
  ['red chili', 'Red Chilli'],
  ['chilli', 'Chilli'],
  ['chili', 'Chilli'],
  ['chilli powder', 'Chilli Powder'],
  ['red chilli powder', 'Red Chilli Powder'],
  ['chili powder', 'Chilli Powder'],
  ['lal mirch', 'Red Chilli Powder'],
  ['capsicum', 'Green Pepper'],
  ['green capsicum', 'Green Pepper'],
  ['bell pepper', 'Red Pepper'],
  ['red bell pepper', 'Red Pepper'],
  ['green bell pepper', 'Green Pepper'],
  ['yellow bell pepper', 'Yellow Pepper'],
  ['shimla mirch', 'Green Pepper'],

  // Coriander leaves vs seeds vs powder (STRICTLY SEPARATE)
  ['coriander leaves', 'Coriander Leaves'],
  ['fresh coriander', 'Coriander Leaves'],
  ['cilantro', 'Coriander Leaves'],
  ['dhaniya', 'Coriander Leaves'],
  ['dhaniya leaves', 'Coriander Leaves'],
  ['coriander', 'Coriander'],
  ['coriander seeds', 'Coriander Seeds'],
  ['sabut dhaniya', 'Coriander Seeds'],
  ['coriander powder', 'Ground Coriander'],
  ['ground coriander', 'Ground Coriander'],
  ['dhaniya powder', 'Ground Coriander'],

  // Ginger fresh vs powder vs paste (STRICTLY SEPARATE)
  ['ginger', 'Ginger'],
  ['fresh ginger', 'Ginger'],
  ['ginger root', 'Ginger'],
  ['adrak', 'Ginger'],
  ['ginger powder', 'Ground Ginger'],
  ['ground ginger', 'Ground Ginger'],
  ['dry ginger', 'Ground Ginger'],
  ['saunth', 'Ground Ginger'],
  ['ginger garlic paste', 'Ginger Garlic Paste'],
  ['ginger paste', 'Ginger Paste'],

  // Common everyday & Indian pantry staples
  ['spinach', 'Spinach'],
  ['fresh spinach', 'Spinach'],
  ['baby spinach', 'Spinach'],
  ['palak', 'Spinach'],
  ['milk', 'Milk'],
  ['whole milk', 'Milk'],
  ['full cream milk', 'Milk'],
  ['doodh', 'Milk'],
  ['rice', 'Rice'],
  ['basmati rice', 'Basmati Rice'],
  ['chawal', 'Rice'],
  ['turmeric', 'Turmeric'],
  ['turmeric powder', 'Turmeric'],
  ['haldi', 'Turmeric'],
  ['cumin', 'Cumin'],
  ['cumin seeds', 'Cumin Seeds'],
  ['jeera', 'Cumin Seeds'],
  ['bread', 'Bread'],
  ['sourdough', 'Bread'],
  ['sourdough bread', 'Bread'],
  ['garlic', 'Garlic'],
  ['lahsun', 'Garlic'],
  ['egg', 'Eggs'],
  ['eggs', 'Eggs'],
  ['anda', 'Eggs'],
  ['curd', 'Greek Yogurt'],
  ['dahi', 'Greek Yogurt'],
  ['yogurt', 'Yogurt'],
  ['yoghurt', 'Yogurt'],
  ['paneer', 'Paneer'],
  ['cottage cheese', 'Paneer'],
  ['cheese', 'Cheddar Cheese'],
  ['cheddar', 'Cheddar Cheese'],
  ['mozzarella', 'Mozzarella'],
  ['butter', 'Butter'],
  ['ghee', 'Ghee'],
  ['lemon', 'Lemon'],
  ['nimbu', 'Lemon'],
  ['lime', 'Lime'],
  ['carrot', 'Carrots'],
  ['carrots', 'Carrots'],
  ['gajar', 'Carrots'],
  ['cucumber', 'Cucumber'],
  ['kheera', 'Cucumber'],
  ['eggplant', 'Aubergine'],
  ['brinjal', 'Aubergine'],
  ['baingan', 'Aubergine'],
  ['cauliflower', 'Cauliflower'],
  ['gobhi', 'Cauliflower'],
  ['cabbage', 'Cabbage'],
  ['peas', 'Peas'],
  ['green peas', 'Peas'],
  ['matar', 'Peas'],
  ['mushroom', 'Mushrooms'],
  ['mushrooms', 'Mushrooms'],
  ['chicken', 'Chicken'],
  ['chicken breast', 'Chicken Breast'],
  ['olive oil', 'Olive Oil'],
  ['oil', 'Vegetable Oil'],
  ['flour', 'Plain Flour'],
  ['wheat flour', 'Plain Flour'],
  ['atta', 'Plain Flour'],
  ['sugar', 'Sugar'],
  ['salt', 'Salt'],
  ['banana', 'Banana'],
  ['apple', 'Apples'],
  ['orange', 'Orange'],
  ['mango', 'Mango'],
  ['lemon juice', 'Lemon Juice'],
  ['mint', 'Mint'],
  ['pudina', 'Mint'],
  ['basil', 'Basil'],
  ['parsley', 'Parsley'],
  ['lentils', 'Lentils'],
  ['dal', 'Lentils'],
  ['chickpeas', 'Chickpeas'],
  ['chana', 'Chickpeas'],
])

// Guard pairs: if query contains left token(s), candidate must NOT contain incompatible right token(s)
const INCOMPATIBLE_RULES = [
  {
    queryHas: ['seed', 'seeds'],
    rejectCandidateHas: ['leaf', 'leaves', 'fresh', 'ground', 'powder', 'paste', 'oil'],
  },
  {
    queryHas: ['leaf', 'leaves', 'cilantro', 'fresh'],
    rejectCandidateHas: ['seed', 'seeds', 'powder', 'ground', 'paste', 'sauce', 'oil', 'dried'],
  },
  {
    queryHas: ['powder', 'ground', 'dry', 'dried'],
    rejectCandidateHas: ['paste', 'cordial', 'juice', 'jam', 'fresh', 'leaves', 'seeds', 'sauce', 'syrup'],
  },
  {
    queryHas: ['spring', 'scallion'],
    rejectCandidateHas: ['red onion', 'white onion', 'shallot', 'powder'],
  },
  {
    queryHas: ['chilli', 'chili'],
    rejectCandidateHas: ['bell', 'capsicum', 'jam', 'sauce', 'bean paste', 'oil'],
  },
  {
    queryHas: ['bell pepper', 'capsicum', 'shimla'],
    rejectCandidateHas: ['chilli', 'chili', 'black pepper', 'white pepper', 'cayenne', 'flakes', 'powder', 'sauce'],
  },
  {
    queryHas: ['sweet potato'],
    rejectCandidateHas: ['starch', 'buns', 'fries'],
  },
]

function isCandidateIncompatible(queryClean, candidateClean) {
  for (const rule of INCOMPATIBLE_RULES) {
    const triggered = rule.queryHas.some((tok) => queryClean.includes(tok))
    if (!triggered) continue
    // Only reject if the query itself doesn't also ask for the rejected term
    const blocked = rule.rejectCandidateHas.some(
      (bad) => candidateClean.includes(bad) && !queryClean.includes(bad),
    )
    if (blocked) return true
  }
  // Prevent matching "sweet potato" when query is just "potato"
  if (queryClean.includes('potato') && !queryClean.includes('sweet') && candidateClean.includes('sweet')) {
    return true
  }
  // Prevent matching "spring onion" when query is just "onion"
  if (
    queryClean.includes('onion') &&
    !queryClean.includes('spring') &&
    !queryClean.includes('green') &&
    candidateClean.includes('spring')
  ) {
    return true
  }
  // Prevent matching "powder"/"ground"/"sauce"/"juice"/"paste" unless user asked for it
  const formModifiers = ['powder', 'ground', 'sauce', 'juice', 'jam', 'paste', 'oil', 'syrup', 'cordial', 'vinegar', 'extract', 'starch', 'flakes', 'seeds']
  for (const mod of formModifiers) {
    if (candidateClean.includes(mod) && !queryClean.includes(mod)) {
      return true
    }
  }
  return false
}

export function buildTheMealDbImageUrl(exactName, size = 'Medium') {
  const encoded = encodeURIComponent(exactName)
  return size === 'full'
    ? `${THEMEALDB_IMAGE_BASE}/${encoded}.png`
    : `${THEMEALDB_IMAGE_BASE}/${encoded}-${size}.png`
}

async function loadIngredientCatalog() {
  if (catalogCache) return catalogCache
  if (!catalogPromise) {
    catalogPromise = fetch(THEMEALDB_LIST_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json()
      })
      .then((data) => {
        const meals = Array.isArray(data?.meals) ? data.meals : []
        const byLower = new Map()
        const entries = []
        for (const row of meals) {
          const name = String(row?.strIngredient || '').trim()
          if (!name) continue
          const lower = cleanName(name)
          if (!byLower.has(lower)) {
            byLower.set(lower, name)
            entries.push({ name, lower, words: lower.split(' ').filter(Boolean) })
          }
        }
        catalogCache = { byLower, entries }
        return catalogCache
      })
      .catch(() => {
        catalogPromise = null
        return null
      })
  }
  return catalogPromise
}

/**
 * Pure matcher that can be unit-tested in Node with any catalog list.
 */
export function matchIngredientInCatalog(rawName, catalog) {
  if (!catalog || !rawName) return null
  const query = cleanName(rawName)
  if (query.length < 2) return null

  const { byLower, entries } = catalog
  const simplified = stripQualifiers(query)

  // 1. Exact alias hit (most accurate for disambiguated & Indian terms)
  const aliasTarget = EXACT_ALIAS_MAP.get(query) || EXACT_ALIAS_MAP.get(simplified)
  if (aliasTarget) {
    const verifiedName = byLower.get(cleanName(aliasTarget)) || aliasTarget
    if (byLower.has(cleanName(aliasTarget))) {
      return {
        matchedName: verifiedName,
        imageUrl: buildTheMealDbImageUrl(verifiedName, 'Medium'),
        source: 'auto',
        provider: IMAGE_PROVIDER_NAME,
        matchType: 'alias',
      }
    }
  }

  // 2. Exact catalog name match
  if (byLower.has(query)) {
    const exact = byLower.get(query)
    return {
      matchedName: exact,
      imageUrl: buildTheMealDbImageUrl(exact, 'Medium'),
      source: 'auto',
      provider: IMAGE_PROVIDER_NAME,
      matchType: 'exact',
    }
  }

  if (byLower.has(simplified)) {
    const exact = byLower.get(simplified)
    return {
      matchedName: exact,
      imageUrl: buildTheMealDbImageUrl(exact, 'Medium'),
      source: 'auto',
      provider: IMAGE_PROVIDER_NAME,
      matchType: 'exact',
    }
  }

  // 3. Singular / plural exact match
  const candidatesToTry = []
  if (simplified.endsWith('es') && simplified.length > 4) {
    candidatesToTry.push(simplified.slice(0, -2))
  }
  if (simplified.endsWith('s') && simplified.length > 3 && !simplified.endsWith('ss')) {
    candidatesToTry.push(simplified.slice(0, -1))
  } else {
    candidatesToTry.push(`${simplified}s`, `${simplified}es`)
  }
  for (const variant of candidatesToTry) {
    if (byLower.has(variant)) {
      const exact = byLower.get(variant)
      return {
        matchedName: exact,
        imageUrl: buildTheMealDbImageUrl(exact, 'Medium'),
        source: 'auto',
        provider: IMAGE_PROVIDER_NAME,
        matchType: 'plural',
      }
    }
  }

  // 4. Conservative word-overlap match with strict incompatibility guards
  const queryWords = simplified.split(' ').filter((w) => w.length >= 2)
  let best = null
  let bestScore = 0

  for (const entry of entries) {
    if (isCandidateIncompatible(query, entry.lower)) continue

    // Every word in query must exist in candidate (e.g. "basmati rice" -> "Basmati Rice")
    const allQueryWordsPresent = queryWords.every((qw) =>
      entry.words.some((ew) => ew === qw || ew === `${qw}s` || qw === `${ew}s`),
    )
    if (!allQueryWordsPresent) continue

    const extraWordCount = Math.max(0, entry.words.length - queryWords.length)
    // Reject overly distant compound products (e.g. "garlic" matching "roasted garlic butter spread")
    if (extraWordCount > 1) continue

    const score = 100 - extraWordCount * 22 - entry.lower.length * 0.2
    if (score > bestScore) {
      bestScore = score
      best = entry.name
    }
  }

  if (best && bestScore >= 70) {
    return {
      matchedName: best,
      imageUrl: buildTheMealDbImageUrl(best, 'Medium'),
      source: 'auto',
      provider: IMAGE_PROVIDER_NAME,
      matchType: 'token',
    }
  }

  // No reliable match — return null so UI displays clean category placeholder
  return null
}

/**
 * Fetch the best matching isolated photograph URL for an ingredient name.
 * Returns null if offline, ambiguous, or no reliable match exists.
 */
export async function fetchIngredientImageByName(rawName, category = '') {
  const key = `${cleanName(rawName)}|${cleanName(category)}`
  if (!cleanName(rawName) || cleanName(rawName).length < 2) return null
  if (imageMatchCache.has(key)) return imageMatchCache.get(key)

  const catalog = await loadIngredientCatalog()
  if (!catalog) return null

  const match = matchIngredientInCatalog(rawName, catalog)
  imageMatchCache.set(key, match)
  return match
}

/**
 * Synchronous keyword-based category suggestion for manual typing and
 * AI scan results (since backend /api/ingredients/identify only returns
 * { name, description } without a category field).
 * Clearly labeled as a "Suggested" category in the UI.
 */
const CATEGORY_KEYWORDS = [
  {
    category: 'Vegetables',
    terms: [
      'tomato', 'potato', 'aloo', 'onion', 'pyaz', 'spinach', 'palak', 'carrot', 'gajar',
      'capsicum', 'bell pepper', 'shimla mirch', 'broccoli', 'cauliflower', 'gobhi',
      'cabbage', 'peas', 'matar', 'mushroom', 'cucumber', 'kheera', 'brinjal', 'eggplant',
      'aubergine', 'baingan', 'garlic', 'lahsun', 'ginger', 'adrak', 'chilli', 'chili',
      'mirch', 'spring onion', 'scallion', 'lettuce', 'celery', 'zucchini', 'courgette',
      'pumpkin', 'okra', 'bhindi', 'radish', 'beetroot', 'corn', 'beans', 'coriander leaves',
      'cilantro', 'dhaniya', 'mint', 'pudina', 'parsley', 'basil', 'methi', 'fenugreek',
    ],
  },
  {
    category: 'Fruits',
    terms: [
      'apple', 'banana', 'orange', 'mango', 'lemon', 'nimbu', 'lime', 'grape', 'berry',
      'strawberry', 'blueberry', 'pineapple', 'papaya', 'watermelon', 'peach', 'pear',
      'plum', 'kiwi', 'avocado', 'pomegranate', 'coconut', 'cherry', 'fig', 'dates',
    ],
  },
  {
    category: 'Dairy',
    terms: [
      'milk', 'doodh', 'cheese', 'paneer', 'butter', 'ghee', 'curd', 'dahi', 'yogurt',
      'yoghurt', 'cream', 'mozzarella', 'cheddar', 'parmesan', 'ricotta', 'feta',
      'buttermilk', 'malai', 'khoya',
    ],
  },
  {
    category: 'Grains',
    terms: [
      'rice', 'chawal', 'basmati', 'flour', 'atta', 'maida', 'besan', 'wheat', 'oats',
      'pasta', 'spaghetti', 'noodle', 'quinoa', 'barley', 'semolina', 'sooji', 'rava',
      'dal', 'lentil', 'chickpea', 'chana', 'rajma', 'kidney bean', 'moong', 'urad',
      'poha', 'couscous', 'millet',
    ],
  },
  {
    category: 'Spices',
    terms: [
      'turmeric', 'haldi', 'cumin', 'jeera', 'coriander seeds', 'coriander powder',
      'ground coriander', 'masala', 'garam masala', 'pepper', 'cinnamon', 'dalchini',
      'cardamom', 'elaichi', 'clove', 'laung', 'paprika', 'oregano', 'thyme', 'rosemary',
      'mustard seed', 'saffron', 'kesar', 'nutmeg', 'ginger powder', 'chilli powder',
      'red chilli powder', 'chili flakes', 'bay leaf', 'ajwain', 'hing', 'salt',
    ],
  },
  {
    category: 'Meat & Seafood',
    terms: [
      'chicken', 'egg', 'eggs', 'anda', 'fish', 'salmon', 'tuna', 'shrimp', 'prawn',
      'mutton', 'lamb', 'beef', 'pork', 'turkey', 'bacon', 'sausage', 'crab', 'squid',
    ],
  },
  {
    category: 'Bakery',
    terms: [
      'bread', 'sourdough', 'baguette', 'bun', 'roll', 'croissant', 'pita', 'tortilla',
      'naan', 'roti', 'toast', 'bagel', 'muffin', 'pav', 'loaf',
    ],
  },
]

export function suggestIngredientCategory(rawName) {
  const cleaned = cleanName(rawName)
  if (!cleaned || cleaned.length < 2) return null

  // Check longer multi-word phrases before single words (e.g. "coriander powder" -> Spices, not Vegetables)
  let bestCategory = null
  let bestTermLength = 0

  for (const group of CATEGORY_KEYWORDS) {
    for (const term of group.terms) {
      if (cleaned === term || cleaned.includes(term)) {
        if (term.length > bestTermLength) {
          bestTermLength = term.length
          bestCategory = group.category
        }
      }
    }
  }

  return bestCategory
}

/**
 * Normalize an ingredient display name (Title Case, single spaces).
 */
export function normalizeDisplayName(rawName) {
  const trimmed = String(rawName || '').trim().replace(/\s+/g, ' ')
  if (!trimmed) return ''
  return trimmed
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}
