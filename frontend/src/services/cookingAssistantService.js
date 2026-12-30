import apiClient, { isBackendConfigured } from './apiClient'
import { discoverPantryRecipes, ingredientsMatch } from './recipeService'
import { SAMPLE_SUBSTITUTIONS } from '../utilities/sampleSubstitutionsData'
import {
  detectStepDuration,
  formatReadableQuantity,
} from '../utilities/cookingAssistantHelpers'

/**
 * Exact Flask + Gemini endpoint contracts inspected on origin/backend-ai
 * (backend/routes/assistant_routes.py):
 * - POST /api/recipes/substitute  { recipe_name, missing_ingredient, diet, allergies }
 * - POST /api/recipes/adjust      { original_servings, new_servings, ingredients }
 * - POST /api/chat                { recipe_name, ingredients, question }
 *
 * Active automatically when VITE_API_BASE_URL is configured and backend Stage 6
 * is merged into the running backend. Otherwise uses clearly labelled demo data.
 */
const SUBSTITUTION_API_ENDPOINT = '/api/recipes/substitute'
const ADJUST_SERVINGS_API_ENDPOINT = '/api/recipes/adjust'
const CHAT_API_ENDPOINT = '/api/chat'

export function isSubstitutionApiConfigured() {
  return Boolean(isBackendConfigured() && SUBSTITUTION_API_ENDPOINT)
}

export function isChatApiConfigured() {
  return Boolean(isBackendConfigured() && CHAT_API_ENDPOINT)
}

function findDemoSubstitutions(ingredientName, dietaryPreference) {
  const query = String(ingredientName || '').trim().toLowerCase()
  const diet = dietaryPreference || 'No preference'

  const entry = SAMPLE_SUBSTITUTIONS.find((group) =>
    group.match.some(
      (term) => query === term || query.includes(term) || term.includes(query),
    ),
  )

  if (!entry) return []

  return entry.options.filter((option) => {
    if (diet === 'No preference') return true
    if (diet === 'Vegetarian') {
      return option.dietaryTags.includes('Vegetarian') || option.dietaryTags.includes('Vegan')
    }
    return option.dietaryTags.includes(diet)
  })
}

/**
 * Fetch ingredient substitutions (live API when configured, otherwise clearly
 * labelled sample substitution guide filtered by recipe dietary style).
 */
export async function getIngredientSubstitutions({
  ingredientName,
  recipeTitle = '',
  dietary = 'No preference',
  allergies = [],
}) {
  if (!ingredientName) {
    return { options: [], source: 'demo', note: '' }
  }

  if (isSubstitutionApiConfigured()) {
    const response = await apiClient.post(SUBSTITUTION_API_ENDPOINT, {
      recipe_name: recipeTitle || 'Recipe',
      missing_ingredient: ingredientName,
      diet: dietary === 'No preference' ? 'Any' : dietary,
      allergies: Array.isArray(allergies) ? allergies : [],
    })
    const rawSubs = Array.isArray(response.data?.substitutes)
      ? response.data.substitutes
      : []
    const normalized = rawSubs.map((sub) => ({
      name: sub.name || 'Alternative',
      ratio: sub.suggested_quantity || 'To taste',
      impact: [sub.reason, sub.taste_texture_differences].filter(Boolean).join(' '),
      limitation:
        sub.dietary_warnings && sub.dietary_warnings !== 'None'
          ? sub.dietary_warnings
          : 'Results vary by cooking method—always inspect ingredients.',
    }))
    return {
      options: normalized,
      source: 'api',
      note: 'AI-suggested substitutes via backend Gemini service. Verify allergens before using.',
    }
  }

  const options = findDemoSubstitutions(ingredientName, dietary)
  return {
    options,
    source: 'demo',
    note:
      options.length > 0
        ? 'Sample guidance only — results depend on brand, seasoning, and cooking method.'
        : `No pre-written sample substitute is listed for "${ingredientName}" under the ${dietary} filter yet.`,
  }
}

/**
 * Optional backend serving-scaling helper matching POST /api/recipes/adjust.
 */
export async function adjustServingsApi({ originalServings, newServings, ingredients }) {
  if (!isBackendConfigured()) return null
  const response = await apiClient.post(ADJUST_SERVINGS_API_ENDPOINT, {
    original_servings: Number(originalServings),
    new_servings: Number(newServings),
    ingredients: ingredients.map((item) => ({
      name: item.name,
      quantity: Number(item.originalQuantity ?? item.quantity),
      unit: item.unit || '',
    })),
  })
  return Array.isArray(response.data?.ingredients) ? response.data.ingredients : null
}

/**
 * Send a question to the Cooking Assistant chatbot.
 * Uses the real Flask endpoint when configured; otherwise produces clearly
 * labelled sample context-aware responses (NOT real AI).
 */
export async function askCookingAssistant({
  message,
  recipe = null,
  currentStepIndex = 0,
  servings = 2,
  scaledIngredients = [],
  pantryIngredients = [],
  preferences = {},
}) {
  const question = String(message || '').trim()
  if (!question) {
    throw new Error('Please type a question before sending.')
  }

  const pantryNames = pantryIngredients.map((item) =>
    typeof item === 'string' ? item : item?.name || '',
  ).filter(Boolean)

  if (isChatApiConfigured()) {
    // Sends recipe + pantry context matching origin/main POST /api/chat schema
    // (note: backend currently accepts recipe_name, ingredients[], question)
    const contextIngredients =
      scaledIngredients.length > 0
        ? scaledIngredients.map((item) => `${item.scaledQuantity ?? item.quantity ?? ''} ${item.unit || ''} ${item.name || ''}`.trim()).filter(Boolean)
        : pantryIngredients.map((item) =>
            typeof item === 'string'
              ? item
              : `${item.quantity ?? ''} ${item.unit ?? ''} ${item.name}`.trim(),
          )

    const response = await apiClient.post(CHAT_API_ENDPOINT, {
      recipe_name: recipe?.title || 'Pantry Assistant',
      ingredients: contextIngredients,
      question,
    })
    return {
      reply: response.data?.answer || 'Sorry, no response was returned.',
      source: 'api',
    }
  }

  // Simulated short delay for natural pacing in Demo Mode
  await new Promise((resolve) => window.setTimeout(resolve, 480))

  const q = question.toLowerCase()
  const stepText = recipe?.steps?.[currentStepIndex] || ''
  const stepNum = currentStepIndex + 1
  const stepDuration = detectStepDuration(stepText)
  const title = recipe?.title || 'this recipe'

  const discovery = discoverPantryRecipes({
    ingredients: pantryNames,
    preferences,
    source: 'demo',
  })

  let reply = ''

  // Pantry discovery intent: "what can I cook", "from my pantry", "without onion", "20 minutes", "vegetarian"
  if (
    q.includes('what can i cook') ||
    q.includes('what i have') ||
    q.includes('from my pantry') ||
    q.includes('without ') ||
    q.includes('minute') ||
    q.includes('suggest ') ||
    q.includes('vegetarian') ||
    q.includes('vegan')
  ) {
    if (pantryNames.length === 0) {
      reply =
        'Sample pantry reply: Your pantry is currently empty. Add ingredients in My Ingredients so YumAi can recommend Ready to Cook dishes tailored to what you have.'
    } else {
      let pool = discovery.all

      // Filter excluded item if user wrote "without <item>"
      const withoutMatch = q.match(/without\s+([a-z]+)/)
      if (withoutMatch) {
        const excluded = withoutMatch[1]
        pool = pool.filter(
          (r) => !(r.ingredients || []).some((ing) => ingredientsMatch(excluded, ing.name)),
        )
      }

      // Filter time limit if user mentioned minutes (e.g. "in 20 minutes")
      const minMatch = q.match(/(\d+)\s*(?:min|minutes)/)
      if (minMatch) {
        const maxM = Number(minMatch[1])
        pool = pool.filter((r) => (r.prepTimeMinutes || 0) + (r.cookTimeMinutes || 0) <= maxM)
      }

      // Filter diet if user asked explicitly
      if (q.includes('vegan')) {
        pool = pool.filter((r) => r.dietary === 'Vegan')
      } else if (q.includes('vegetarian')) {
        pool = pool.filter((r) => r.dietary === 'Vegetarian' || r.dietary === 'Vegan')
      }

      // Check if user mentioned specific ingredients (e.g. "potatoes and cheese")
      const mentionedMatches = pool.filter((r) =>
        (r.ingredients || []).some((ing) => q.includes(ing.name.toLowerCase().split(' ')[0])),
      )
      if (mentionedMatches.length > 0 && !q.includes('what can i cook')) {
        pool = mentionedMatches
      }

      const top = pool.slice(0, 3)
      if (top.length > 0) {
        const summary = top
          .map((r) => {
            const total = (r.prepTimeMinutes || 0) + (r.cookTimeMinutes || 0)
            const status =
              r.missingCount === 0
                ? 'Ready to Cook'
                : `${r.missingCount} missing (${r.missingIngredients.slice(0, 2).join(', ')})`
            return `• ${r.title} (${total}m — ${status})`
          })
          .join('\n')
        reply = `Sample pantry-aware suggestions using your ${pantryNames.length} pantry items:\n${summary}\n\nOpen any dish in YumAi to start step-by-step cooking.`
      } else {
        reply = `Sample pantry reply: No demo recipes matched every constraint with your current pantry (${pantryNames.slice(0, 5).join(', ')}). Try relaxing the time or ingredient filter, or open the Recipe Generator.`
      }
    }
  } else if (q.includes('missing') && recipe) {
    const missing = recipe.missingIngredients || []
    reply =
      missing.length === 0
        ? `Sample pantry check: You have every required ingredient for ${title}!`
        : `Sample pantry check for ${title}: you are missing ${missing.length} item(s): ${missing.join(', ')}. You can add them directly from View Recipe → Add Missing Ingredients.`
  } else if (
    recipe &&
    (q.includes('complete') || q.includes('done') || q.includes('ready') || q.includes('step'))
  ) {
    const durationCue = stepDuration
      ? ` The step suggests around ${stepDuration.label}, so use the built-in timer as a guide.`
      : ''
    reply = `Sample guidance for Step ${stepNum} of ${title}: watch the texture and aroma described ("${stepText.slice(0, 95)}${stepText.length > 95 ? '...' : ''}").${durationCue} Taste or visually inspect before advancing.`
  } else if (
    q.includes('instead') ||
    q.includes('substitut') ||
    q.includes('replace')
  ) {
    const matchedIng = (recipe?.ingredients || []).find(
      (item) =>
        q.includes(item.name.toLowerCase()) ||
        item.name
          .toLowerCase()
          .split(' ')
          .some((w) => w.length >= 4 && q.includes(w)),
    )
    if (matchedIng) {
      const options = findDemoSubstitutions(matchedIng.name, recipe?.dietary)
      if (options.length > 0) {
        const first = options[0]
        reply = `Sample substitution for ${matchedIng.name}: try ${first.name} (${first.ratio}). ${first.impact} Note: ${first.limitation}`
      } else {
        reply = `Sample mode does not have a substitute listed for ${matchedIng.name} matching ${recipe?.dietary || 'this diet'} yet.`
      }
    } else {
      reply = `Use the "Missing an Ingredient?" selector to pick an ingredient and view dietary-safe sample substitutes.`
    }
  } else if (q.includes('spic') || q.includes('mild') || q.includes('heat')) {
    const dairyHint =
      recipe?.dietary === 'Vegan' || preferences?.dietary === 'Vegan'
        ? 'a splash of coconut milk, extra tomatoes, or lime juice'
        : 'a spoonful of yogurt, milk, or extra tomatoes'
    reply = `Sample tip to soften spice: reduce chili or warming spices by half and balance heat at the end with ${dairyHint}.`
  } else if (
    q.includes('serving') ||
    q.includes('more people') ||
    q.includes('double') ||
    q.includes('scale')
  ) {
    const sampleItems = scaledIngredients
      .slice(0, 3)
      .map((item) => `${formatReadableQuantity(item.scaledQuantity)} ${item.unit} ${item.name}`)
      .join(', ')
    reply = `Use the Serving Size Adjuster (currently ${servings} servings). ${sampleItems ? `Right now that scales to ${sampleItems}.` : 'All recipe quantities update automatically.'}`
  } else if (q.includes('timer') || q.includes('how long') || q.includes('time')) {
    const total = (recipe?.prepTimeMinutes || 0) + (recipe?.cookTimeMinutes || 0)
    reply = stepDuration
      ? `Step ${stepNum} calls for roughly ${stepDuration.label}. Tap "Load Step duration" in the timer panel. Total estimated time: ${total} minutes.`
      : recipe
        ? `Estimated total time for ${title} is ${total} minutes (${recipe.prepTimeMinutes || 0}m prep + ${recipe.cookTimeMinutes || 0}m cook).`
        : 'Pick a recipe to see its exact step timers and total cooking time.'
  } else {
    reply = `Sample pantry-aware reply (AI backend not connected yet): I can see ${pantryNames.length} items in your pantry${pantryNames.length > 0 ? ` (${pantryNames.slice(0, 4).join(', ')}${pantryNames.length > 4 ? '…' : ''})` : ''}. Try asking "What can I cook with what I have?" or "What can I prepare in 20 minutes?".`
  }

  return {
    reply,
    source: 'demo',
  }
}
