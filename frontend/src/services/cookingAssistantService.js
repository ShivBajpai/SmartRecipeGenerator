import apiClient from './apiClient'
import { SAMPLE_SUBSTITUTIONS } from '../utilities/sampleSubstitutionsData'
import {
  detectStepDuration,
  formatReadableQuantity,
} from '../utilities/cookingAssistantHelpers'

/**
 * Future backend integration points for the Cooking Assistant.
 *
 * Inspection of backend/routes/ confirmed only /api/health and /api/health/db exist.
 * No chatbot or substitution endpoints are registered yet, so these remain empty
 * and the UI uses clearly labelled demonstration data. Never place API keys here.
 */
const SUBSTITUTION_API_ENDPOINT = ''
const CHAT_API_ENDPOINT = ''

export function isSubstitutionApiConfigured() {
  return Boolean(import.meta.env.VITE_API_BASE_URL && SUBSTITUTION_API_ENDPOINT)
}

export function isChatApiConfigured() {
  return Boolean(import.meta.env.VITE_API_BASE_URL && CHAT_API_ENDPOINT)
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
}) {
  if (!ingredientName) {
    return { options: [], source: 'demo', note: '' }
  }

  if (isSubstitutionApiConfigured()) {
    const response = await apiClient.post(SUBSTITUTION_API_ENDPOINT, {
      ingredient: ingredientName,
      recipeTitle,
      dietary,
    })
    return {
      options: Array.isArray(response.data?.options) ? response.data.options : [],
      source: 'api',
      note: '',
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
 * Send a question to the Cooking Assistant chatbot.
 * Uses the real Flask endpoint when configured; otherwise produces clearly
 * labelled sample context-aware responses (NOT real AI).
 */
export async function askCookingAssistant({
  message,
  recipe,
  currentStepIndex = 0,
  servings = 2,
  scaledIngredients = [],
}) {
  const question = String(message || '').trim()
  if (!question) {
    throw new Error('Please type a question before sending.')
  }

  if (isChatApiConfigured()) {
    const response = await apiClient.post(CHAT_API_ENDPOINT, {
      message: question,
      recipeTitle: recipe?.title || '',
      currentStep: recipe?.steps?.[currentStepIndex] || '',
      servings,
      ingredients: scaledIngredients.map((item) => `${item.quantity} ${item.unit} ${item.name}`),
    })
    return {
      reply: response.data?.reply || 'Sorry, no response was returned.',
      source: 'api',
    }
  }

  // Simulated short response delay for natural pacing in Demo Mode
  await new Promise((resolve) => window.setTimeout(resolve, 550))

  const q = question.toLowerCase()
  const stepText = recipe?.steps?.[currentStepIndex] || ''
  const stepNum = currentStepIndex + 1
  const stepDuration = detectStepDuration(stepText)
  const title = recipe?.title || 'this recipe'

  let reply = ''

  if (q.includes('complete') || q.includes('done') || q.includes('ready') || q.includes('step')) {
    const durationCue = stepDuration
      ? ` The step suggests around ${stepDuration.label}, so use the built-in timer as a guide.`
      : ''
    reply = `Sample guidance for Step ${stepNum} of ${title}: watch the texture and aroma described ("${stepText.slice(0, 95)}${stepText.length > 95 ? '...' : ''}").${durationCue} Taste or visually inspect before advancing—stop early if anything begins browning too quickly.`
  } else if (
    q.includes('instead') ||
    q.includes('substitut') ||
    q.includes('replace') ||
    q.includes('missing')
  ) {
    // Check if the user mentioned a specific recipe ingredient
    const matchedIng = (recipe?.ingredients || []).find((item) =>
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
        reply = `Sample substitution for ${matchedIng.name} (${recipe?.dietary || 'flexible'}): try ${first.name} (${first.ratio}). ${first.impact} Note: ${first.limitation}`
      } else {
        reply = `Sample mode does not have a verified substitute for ${matchedIng.name} matching ${recipe?.dietary || 'this diet'} yet. Check the "Missing an Ingredient?" panel above for other options.`
      }
    } else {
      reply = `Use the "Missing an Ingredient?" selector on this page to pick any ingredient from ${title} and inspect sample swaps tailored to ${recipe?.dietary || 'your dietary style'}—along with flavour trade-offs.`
    }
  } else if (q.includes('spic') || q.includes('mild') || q.includes('heat') || q.includes('hot')) {
    const dairyHint =
      recipe?.dietary === 'Vegan'
        ? 'a splash of coconut milk, extra tomatoes, or a squeeze of lime'
        : 'a spoonful of yogurt, a splash of milk, or extra tomatoes'
    reply = `Sample tip to dial down spice in ${title}: reduce chili flakes or warming spices by half to start, then balance heat at the end with ${dairyHint}. Serving alongside rice or toasted sourdough also softens spice nicely.`
  } else if (
    q.includes('serving') ||
    q.includes('more people') ||
    q.includes('double') ||
    q.includes('scale') ||
    q.includes('portion')
  ) {
    const sampleItems = scaledIngredients
      .slice(0, 3)
      .map((item) => `${formatReadableQuantity(item.scaledQuantity)} ${item.unit} ${item.name}`)
      .join(', ')
    reply = `You can adjust portions directly using the Serving Size Adjuster panel (currently set to ${servings} ${servings === 1 ? 'serving' : 'servings'}). For example, it currently scales ${sampleItems || 'all ingredients'} automatically. When doubling recipes, use a wider pan and keep seasoning slightly cautious until tasting.`
  } else if (q.includes('timer') || q.includes('how long') || q.includes('time')) {
    const total = (recipe?.prepTimeMinutes || 0) + (recipe?.cookTimeMinutes || 0)
    reply = stepDuration
      ? `Step ${stepNum} calls for roughly ${stepDuration.label}. Tap "Use step timer" above the timer ring to load it automatically. Total estimated time for ${title} is ${total} minutes.`
      : `Step ${stepNum} does not specify a strict countdown—rely on visual cues. Overall, ${title} takes about ${total} minutes (${recipe?.prepTimeMinutes || 0} min prep + ${recipe?.cookTimeMinutes || 0} min cook).`
  } else {
    reply = `Sample demo response (AI backend is not connected yet): for ${title}, I can help check when Step ${stepNum} looks done, suggest sample ingredient swaps, explain how to tone down spice, or show how quantities scale for ${servings} servings. Try one of the quick questions below!`
  }

  return {
    reply,
    source: 'demo',
  }
}
