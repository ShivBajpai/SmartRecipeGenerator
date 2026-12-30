import { useState } from 'react'
import chickenQuesadilla from '../assets/recipes/chicken-quesadilla.jpg'
import chineseTomatoEgg from '../assets/recipes/chinese-tomato-egg.jpg'
import goldenKheer from '../assets/recipes/golden-kheer.jpg'
import mexicanRiceBowl from '../assets/recipes/mexican-rice-bowl.jpg'
import palakChickenCurry from '../assets/recipes/palak-chicken-curry.jpg'
import palakDalKhichdi from '../assets/recipes/palak-dal-khichdi.jpg'
import spinachStrataBake from '../assets/recipes/spinach-strata-bake.jpg'
import tomatoPanzanella from '../assets/recipes/tomato-panzanella.jpg'
import tomatoSpinachPasta from '../assets/recipes/tomato-spinach-pasta.jpg'
import tomatoSpinachShakshuka from '../assets/recipes/tomato-spinach-shakshuka.jpg'
import turmericFriedRice from '../assets/recipes/turmeric-fried-rice.jpg'
import tuscanTartine from '../assets/recipes/tuscan-tartine.jpg'

const ALL_RECIPE_PHOTOS = [
  tomatoSpinachShakshuka,
  palakDalKhichdi,
  tomatoSpinachPasta,
  turmericFriedRice,
  palakChickenCurry,
  mexicanRiceBowl,
  chineseTomatoEgg,
  chickenQuesadilla,
  tomatoPanzanella,
  tuscanTartine,
  spinachStrataBake,
  goldenKheer,
]

const CUISINE_PHOTOS = {
  indian: [palakDalKhichdi, palakChickenCurry, turmericFriedRice, goldenKheer, tomatoSpinachShakshuka],
  italian: [tomatoSpinachPasta, tomatoPanzanella, tuscanTartine, spinachStrataBake],
  chinese: [chineseTomatoEgg, turmericFriedRice, palakChickenCurry],
  mexican: [chickenQuesadilla, mexicanRiceBowl, tomatoSpinachShakshuka],
  continental: [spinachStrataBake, tuscanTartine, tomatoPanzanella, tomatoSpinachPasta],
}

const KEYWORD_PHOTO_RULES = [
  [/pasta|penne|spaghetti|macaroni|lasagna|risotto/, tomatoSpinachPasta],
  [/khichdi|dal|lentil|rajma|chana|chole/, palakDalKhichdi],
  [/fried\s*rice|pulao|biryani|rice\b/, turmericFriedRice],
  [/kheer|dessert|sweet|pudding|halwa|payasam|cake/, goldenKheer],
  [/quesadilla|taco|wrap|roll|paratha|roti|naan|frankie/, chickenQuesadilla],
  [/bowl|burrito|fajita|nachos|mexican/, mexicanRiceBowl],
  [/egg|omelette|bhurji|scramble|frittata|shakshuka/, chineseTomatoEgg],
  [/toast|sandwich|bruschetta|tartine|bread|burger/, tuscanTartine],
  [/salad|panzanella|chaat|slaw/, tomatoPanzanella],
  [/bake|casserole|gratin|strata|pie|roasted/, spinachStrataBake],
  [/curry|masala|sabzi|gravy|tikka|korma|stew|rassa|soup|chicken|paneer/, palakChickenCurry],
]

function hashText(text) {
  let hash = 0
  const s = String(text || '')
  for (let i = 0; i < s.length; i += 1) {
    hash = (hash * 31 + s.charCodeAt(i)) | 0
  }
  return Math.abs(hash)
}

function pickFallbackPhoto(alt = '', cuisine = '') {
  const lowerTitle = String(alt || '').toLowerCase()
  for (const [pattern, photo] of KEYWORD_PHOTO_RULES) {
    if (pattern.test(lowerTitle)) return photo
  }

  const cuisineKey = String(cuisine || '').trim().toLowerCase()
  const pool = CUISINE_PHOTOS[cuisineKey] || ALL_RECIPE_PHOTOS
  return pool[hashText(lowerTitle || cuisineKey) % pool.length]
}

/**
 * Editorial recipe image that always renders a real photograph:
 * uses the provided `src` when valid, and intelligently picks a bundled
 * recipe photo by dish name / cuisine for AI-generated recipes.
 */
function RecipeImage({ src, alt, cuisine = 'Continental', className = '' }) {
  const [hasError, setHasError] = useState(false)
  const [isLoaded, setIsLoaded] = useState(false)

  const resolvedSrc = !src || hasError ? pickFallbackPhoto(alt, cuisine) : src

  return (
    <div className="relative h-full w-full overflow-hidden bg-cream-dark">
      {!isLoaded && (
        <div aria-hidden="true" className="absolute inset-0 animate-shimmer" />
      )}
      <img
        src={resolvedSrc}
        alt={alt}
        loading="lazy"
        onLoad={() => setIsLoaded(true)}
        onError={() => {
          if (!hasError) {
            setHasError(true)
          } else {
            setIsLoaded(true)
          }
        }}
        className={[
          'h-full w-full object-cover transition-all duration-500',
          isLoaded ? 'opacity-100' : 'opacity-0',
          className,
        ].join(' ')}
      />
    </div>
  )
}

export default RecipeImage
