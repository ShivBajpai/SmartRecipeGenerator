/**
 * Frontend-only demonstration recipe catalog & preference options.
 *
 * IMPORTANT:
 * Kept strictly separate from src/services/apiClient.js so real Flask + Gemini
 * responses can replace SAMPLE_RECIPES cleanly once the backend endpoint ships.
 *
 * All editorial dish photographs are bundled locally from src/assets/recipes/
 * so they load reliably offline with zero external URL dependencies.
 */
import chickenQuesadillaImg from '../assets/recipes/chicken-quesadilla.jpg'
import chineseTomatoEggImg from '../assets/recipes/chinese-tomato-egg.jpg'
import goldenKheerImg from '../assets/recipes/golden-kheer.jpg'
import mexicanRiceBowlImg from '../assets/recipes/mexican-rice-bowl.jpg'
import palakChickenCurryImg from '../assets/recipes/palak-chicken-curry.jpg'
import palakDalKhichdiImg from '../assets/recipes/palak-dal-khichdi.jpg'
import spinachStrataBakeImg from '../assets/recipes/spinach-strata-bake.jpg'
import tomatoPanzanellaImg from '../assets/recipes/tomato-panzanella.jpg'
import tomatoSpinachPastaImg from '../assets/recipes/tomato-spinach-pasta.jpg'
import tomatoSpinachShakshukaImg from '../assets/recipes/tomato-spinach-shakshuka.jpg'
import turmericFriedRiceImg from '../assets/recipes/turmeric-fried-rice.jpg'
import tuscanTartineImg from '../assets/recipes/tuscan-tartine.jpg'

export const CUISINE_OPTIONS = [
  'Any cuisine',
  'Indian',
  'Italian',
  'Chinese',
  'Mexican',
  'Continental',
]

export const DIETARY_OPTIONS = [
  'No preference',
  'Vegetarian',
  'Vegan',
  'Eggetarian',
  'Non-vegetarian',
]

export const COOKING_TIME_OPTIONS = [
  { value: 'any', label: 'Any time' },
  { value: 'under-15', label: 'Under 15 minutes' },
  { value: '15-30', label: '15–30 minutes' },
  { value: '30-60', label: '30–60 minutes' },
  { value: 'over-60', label: 'Above 60 minutes' },
]

export const DIFFICULTY_OPTIONS = ['Any', 'Easy', 'Medium', 'Hard']

export const DEFAULT_RECIPE_PREFERENCES = {
  cuisine: 'Any cuisine',
  dietary: 'No preference',
  cookingTime: 'any',
  difficulty: 'Any',
  servings: 2,
}

export const SAMPLE_RECIPES = [
  {
    id: 'demo_palak_dal_khichdi',
    title: 'Palak Tomato Dal Khichdi',
    description:
      'A comforting, turmeric-kissed Indian rice and lentil bowl finished with wilted fresh spinach and jammy blistered Roma tomatoes.',
    cuisine: 'Indian',
    dietary: 'Vegetarian',
    difficulty: 'Easy',
    prepTimeMinutes: 10,
    cookTimeMinutes: 25,
    baseServings: 2,
    image: palakDalKhichdiImg,
    ingredients: [
      { name: 'Basmati Rice', quantity: 0.5, unit: 'cup' },
      { name: 'Fresh Spinach', quantity: 150, unit: 'g' },
      { name: 'Roma Tomatoes', quantity: 2, unit: 'pieces' },
      { name: 'Turmeric Powder', quantity: 0.5, unit: 'tsp' },
      { name: 'Yellow Moong Dal', quantity: 0.5, unit: 'cup' },
      { name: 'Ghee', quantity: 1, unit: 'tbsp' },
    ],
    steps: [
      'Rinse the basmati rice and yellow moong dal together until the water runs mostly clear.',
      'Warm ghee in a heavy pot over medium heat. Add chopped Roma tomatoes and turmeric powder, cooking for 4 minutes until soft.',
      'Stir in the drained rice and dal along with 3 cups of water and a generous pinch of salt.',
      'Simmer covered on low heat for 18–20 minutes until soft and creamy, stirring once halfway.',
      'Fold in the fresh spinach leaves during the final 2 minutes until just wilted and bright green. Serve warm.',
    ],
  },
  {
    id: 'demo_tuscan_tartine',
    title: 'Tuscan Tomato & Spinach Tartine',
    description:
      'Crisp golden sourdough bread layered with garlicky sautéed spinach, jammy roasted Roma tomatoes, and creamy melted cheese.',
    cuisine: 'Italian',
    dietary: 'Vegetarian',
    difficulty: 'Easy',
    prepTimeMinutes: 5,
    cookTimeMinutes: 8,
    baseServings: 2,
    image: tuscanTartineImg,
    ingredients: [
      { name: 'Sourdough Bread', quantity: 2, unit: 'slices' },
      { name: 'Fresh Spinach', quantity: 100, unit: 'g' },
      { name: 'Roma Tomatoes', quantity: 2, unit: 'pieces' },
      { name: 'Garlic', quantity: 2, unit: 'cloves' },
      { name: 'Mozzarella Cheese', quantity: 60, unit: 'g' },
    ],
    steps: [
      'Toast the thick sourdough bread slices until crisp and deeply golden around the edges.',
      'Sauté sliced garlic in a lightly oiled skillet for 30 seconds, then toss in fresh spinach until wilted.',
      'Halve the Roma tomatoes and briefly sear cut-side down for 2 minutes until lightly blistered.',
      'Pile the garlicky spinach, tomatoes, and cheese over the toasted bread and cover briefly or broil until melted.',
      'Finish with freshly cracked black pepper and serve immediately.',
    ],
  },
  {
    id: 'demo_tomato_spinach_pasta',
    title: 'Creamy Tomato & Spinach Penne',
    description:
      'Velvety Roma tomato and milk sauce tossed with al dente penne, vibrant baby spinach, and toasted garlic notes.',
    cuisine: 'Italian',
    dietary: 'Vegetarian',
    difficulty: 'Medium',
    prepTimeMinutes: 10,
    cookTimeMinutes: 18,
    baseServings: 2,
    image: tomatoSpinachPastaImg,
    ingredients: [
      { name: 'Roma Tomatoes', quantity: 4, unit: 'pieces' },
      { name: 'Fresh Spinach', quantity: 120, unit: 'g' },
      { name: 'Whole Milk', quantity: 150, unit: 'ml' },
      { name: 'Penne Pasta', quantity: 180, unit: 'g' },
      { name: 'Garlic', quantity: 3, unit: 'cloves' },
      { name: 'Parmesan Cheese', quantity: 40, unit: 'g' },
    ],
    steps: [
      'Boil the penne in generously salted water until al dente. Reserve half a cup of pasta water before draining.',
      'In a wide pan, gently sauté minced garlic and diced Roma tomatoes until they break down into a jammy sauce.',
      'Lower the heat and pour in whole milk, stirring steadily until glossy and lightly thickened.',
      'Toss the drained pasta into the sauce along with fresh spinach and a splash of pasta water.',
      'Fold in grated parmesan, adjust seasoning, and plate warm with black pepper.',
    ],
  },
  {
    id: 'demo_turmeric_fried_rice',
    title: 'Golden Turmeric Vegetable Fried Rice',
    description:
      'Fragrant wok-tossed basmati rice tinted golden with turmeric, studded with sweet Roma tomatoes, crisp spinach, and toasted garlic.',
    cuisine: 'Chinese',
    dietary: 'Vegan',
    difficulty: 'Easy',
    prepTimeMinutes: 6,
    cookTimeMinutes: 8,
    baseServings: 2,
    image: turmericFriedRiceImg,
    ingredients: [
      { name: 'Basmati Rice', quantity: 1.5, unit: 'cups' },
      { name: 'Fresh Spinach', quantity: 100, unit: 'g' },
      { name: 'Roma Tomatoes', quantity: 2, unit: 'pieces' },
      { name: 'Turmeric Powder', quantity: 0.5, unit: 'tsp' },
      { name: 'Soy Sauce', quantity: 1.5, unit: 'tbsp' },
      { name: 'Scallions', quantity: 2, unit: 'stalks' },
    ],
    steps: [
      'Heat a wok or wide skillet over high heat with a splash of neutral oil.',
      'Stir-fry the diced Roma tomatoes and sliced scallions for 2 minutes until fragrant.',
      'Add cooked basmati rice and turmeric powder, tossing briskly to coat every grain golden.',
      'Drizzle soy sauce around the rim of the pan and fold in fresh spinach until wilted.',
      'Season to taste, scatter sesame seeds on top if handy, and serve hot.',
    ],
  },
  {
    id: 'demo_chinese_tomato_egg',
    title: 'Chinese Tomato & Egg Drop Rice Bowl',
    description:
      'A classic weeknight comfort bowl: silky folded eggs glossed in tangy-sweet Roma tomato sauce over fluffy steamed basmati rice.',
    cuisine: 'Chinese',
    dietary: 'Eggetarian',
    difficulty: 'Easy',
    prepTimeMinutes: 5,
    cookTimeMinutes: 15,
    baseServings: 2,
    image: chineseTomatoEggImg,
    ingredients: [
      { name: 'Roma Tomatoes', quantity: 3, unit: 'pieces' },
      { name: 'Basmati Rice', quantity: 1, unit: 'cup' },
      { name: 'Eggs', quantity: 3, unit: 'pieces' },
      { name: 'Scallions', quantity: 2, unit: 'stalks' },
      { name: 'Soy Sauce', quantity: 1, unit: 'tbsp' },
    ],
    steps: [
      'Cook basmati rice until fluffy and divide between two warm bowls.',
      'Whisk eggs with a pinch of salt and soft-scramble in a hot oiled skillet until just set; transfer to a plate.',
      'In the same pan, cook wedged Roma tomatoes with a splash of water and soy sauce until saucy and vibrant.',
      'Return the silky eggs to the tomato sauce and gently fold for 30 seconds.',
      'Spoon generously over the rice and garnish with crisp sliced scallions.',
    ],
  },
  {
    id: 'demo_mexican_rice_bowl',
    title: 'Spiced Tomato Rice Fiesta Bowl',
    description:
      'Zesty Mexican-style tomato rice layered with sautéed spinach, protein-rich black beans, avocado, and fresh lime.',
    cuisine: 'Mexican',
    dietary: 'Vegan',
    difficulty: 'Easy',
    prepTimeMinutes: 10,
    cookTimeMinutes: 20,
    baseServings: 2,
    image: mexicanRiceBowlImg,
    ingredients: [
      { name: 'Basmati Rice', quantity: 1, unit: 'cup' },
      { name: 'Roma Tomatoes', quantity: 3, unit: 'pieces' },
      { name: 'Fresh Spinach', quantity: 100, unit: 'g' },
      { name: 'Turmeric Powder', quantity: 0.25, unit: 'tsp' },
      { name: 'Black Beans', quantity: 1, unit: 'cup' },
      { name: 'Lime', quantity: 1, unit: 'piece' },
    ],
    steps: [
      'Blend or finely chop two Roma tomatoes and simmer with basmati rice, turmeric, and water for 16 minutes.',
      'Warm the rinsed black beans with cumin, salt, and a splash of water.',
      'Quickly sauté fresh spinach until bright green and tender.',
      'Assemble bowls with spiced tomato rice, warm beans, sautéed spinach, and diced fresh tomato.',
      'Finish with a generous squeeze of fresh lime juice and sliced avocado if available.',
    ],
  },
  {
    id: 'demo_tomato_panzanella',
    title: 'Garlic Herb Tomato Panzanella',
    description:
      'Crisp golden cubes of toasted sourdough tossed with ripe Roma tomatoes, baby spinach, bright olive oil, and herbs.',
    cuisine: 'Italian',
    dietary: 'Vegan',
    difficulty: 'Easy',
    prepTimeMinutes: 8,
    cookTimeMinutes: 5,
    baseServings: 2,
    image: tomatoPanzanellaImg,
    ingredients: [
      { name: 'Sourdough Bread', quantity: 3, unit: 'slices' },
      { name: 'Roma Tomatoes', quantity: 4, unit: 'pieces' },
      { name: 'Fresh Spinach', quantity: 90, unit: 'g' },
      { name: 'Olive Oil', quantity: 2, unit: 'tbsp' },
      { name: 'Red Wine Vinegar', quantity: 1, unit: 'tbsp' },
    ],
    steps: [
      'Tear or cube the sourdough bread and toast in a dry or lightly oiled skillet until crisp.',
      'Chop the Roma tomatoes into juicy wedges and toss with a pinch of salt to release their juices.',
      'Whisk olive oil and vinegar directly into the tomato juices to form a bright dressing.',
      'Fold in the fresh baby spinach and warm sourdough cubes, resting 2 minutes so the bread absorbs the flavour.',
      'Serve right away while the croutons retain crisp edges.',
    ],
  },
  {
    id: 'demo_tomato_spinach_shakshuka',
    title: 'Spiced Tomato & Spinach Shakshuka',
    description:
      'Poached farm eggs nestled in a bubbling spiced Roma tomato and spinach skillet, served alongside warm crusty sourdough.',
    cuisine: 'Continental',
    dietary: 'Eggetarian',
    difficulty: 'Medium',
    prepTimeMinutes: 10,
    cookTimeMinutes: 25,
    baseServings: 2,
    image: tomatoSpinachShakshukaImg,
    ingredients: [
      { name: 'Roma Tomatoes', quantity: 4, unit: 'pieces' },
      { name: 'Fresh Spinach', quantity: 120, unit: 'g' },
      { name: 'Sourdough Bread', quantity: 2, unit: 'slices' },
      { name: 'Turmeric Powder', quantity: 0.5, unit: 'tsp' },
      { name: 'Eggs', quantity: 2, unit: 'pieces' },
      { name: 'Olive Oil', quantity: 1.5, unit: 'tbsp' },
    ],
    steps: [
      'Heat olive oil in a cast-iron skillet and simmer diced Roma tomatoes with turmeric, paprika, and salt for 12 minutes.',
      'Stir in the fresh spinach until fully wilted and folded into the rich red sauce.',
      'Use a spoon to create two shallow wells in the sauce and crack an egg into each well.',
      'Cover and cook gently over low heat for 6–8 minutes until whites are set and yolks remain luscious.',
      'Toast the sourdough slices until golden and serve directly from the skillet for dipping.',
    ],
  },
  {
    id: 'demo_golden_kheer',
    title: 'Golden Turmeric Cardamom Kheer',
    description:
      'Slow-simmered Indian rice pudding perfumed with warm milk, golden turmeric, cardamom, and silky toasted nuts.',
    cuisine: 'Indian',
    dietary: 'Vegetarian',
    difficulty: 'Medium',
    prepTimeMinutes: 10,
    cookTimeMinutes: 40,
    baseServings: 4,
    image: goldenKheerImg,
    ingredients: [
      { name: 'Basmati Rice', quantity: 0.5, unit: 'cup' },
      { name: 'Whole Milk', quantity: 1, unit: 'litre' },
      { name: 'Turmeric Powder', quantity: 0.25, unit: 'tsp' },
      { name: 'Sugar', quantity: 0.3, unit: 'cup' },
      { name: 'Green Cardamom', quantity: 4, unit: 'pieces' },
    ],
    steps: [
      'Soak basmati rice for 15 minutes, then drain and gently crush half the grains between your fingers.',
      'Bring whole milk to a gentle simmer in a heavy-bottomed saucepan, stirring occasionally so it does not scorch.',
      'Add the rice and turmeric powder; simmer on low heat for 30–35 minutes until thick and velvety.',
      'Stir in sugar and crushed green cardamom pods, cooking another 5 minutes until glossy.',
      'Serve warm or chilled, topped with chopped pistachios if desired.',
    ],
  },
  {
    id: 'demo_palak_chicken_curry',
    title: 'Slow-Simmered Palak Chicken Curry',
    description:
      'Tender chicken pieces braised slowly in a deep emerald spinach and spiced tomato gravy, built for fluffy basmati rice.',
    cuisine: 'Indian',
    dietary: 'Non-vegetarian',
    difficulty: 'Hard',
    prepTimeMinutes: 20,
    cookTimeMinutes: 50,
    baseServings: 4,
    image: palakChickenCurryImg,
    ingredients: [
      { name: 'Fresh Spinach', quantity: 300, unit: 'g' },
      { name: 'Roma Tomatoes', quantity: 3, unit: 'pieces' },
      { name: 'Turmeric Powder', quantity: 1, unit: 'tsp' },
      { name: 'Basmati Rice', quantity: 1.5, unit: 'cups' },
      { name: 'Chicken Thighs', quantity: 500, unit: 'g' },
      { name: 'Whole Milk', quantity: 100, unit: 'ml' },
    ],
    steps: [
      'Blanch the fresh spinach in boiling water for 90 seconds, shock in cold water, and blend into a bright silky purée.',
      'Brown marinated chicken thighs lightly in a heavy pot with turmeric powder, then set aside.',
      'Sauté chopped Roma tomatoes with aromatic spices until dark, jammy, and oil separates cleanly.',
      'Return the chicken with a splash of stock, cover, and gently braise for 30 minutes until tender.',
      'Fold in the spinach purée and whole milk, simmering uncovered for 10 more minutes. Serve alongside steamed basmati rice.',
    ],
  },
  {
    id: 'demo_chicken_quesadilla',
    title: 'Spicy Chicken & Tomato Quesadilla',
    description:
      'Crisp golden tortillas stuffed with tender spiced chicken, melted cheese, wilted spinach, and diced Roma tomatoes.',
    cuisine: 'Mexican',
    dietary: 'Non-vegetarian',
    difficulty: 'Medium',
    prepTimeMinutes: 15,
    cookTimeMinutes: 20,
    baseServings: 2,
    image: chickenQuesadillaImg,
    ingredients: [
      { name: 'Roma Tomatoes', quantity: 2, unit: 'pieces' },
      { name: 'Fresh Spinach', quantity: 80, unit: 'g' },
      { name: 'Turmeric Powder', quantity: 0.25, unit: 'tsp' },
      { name: 'Chicken Breast', quantity: 250, unit: 'g' },
      { name: 'Flour Tortillas', quantity: 2, unit: 'pieces' },
      { name: 'Cheddar Cheese', quantity: 100, unit: 'g' },
    ],
    steps: [
      'Season sliced chicken breast with turmeric, chili flakes, and salt; sear in a hot skillet until golden and cooked through.',
      'Shred or dice the chicken and toss briefly with chopped Roma tomatoes and wilted spinach.',
      'Lay one tortilla in a lightly buttered pan, layer half the cheese, the chicken mixture, and remaining cheese.',
      'Top with the second tortilla and toast 3 minutes per side until crisp and deeply golden.',
      'Rest for 1 minute, slice into wedges, and serve warm with fresh lime.',
    ],
  },
  {
    id: 'demo_spinach_strata_bake',
    title: 'French Herb & Spinach Strata Bake',
    description:
      'An airy overnight-style savory sourdough bake puffed golden with whole milk custard, spinach, and sweet roasted tomatoes.',
    cuisine: 'Continental',
    dietary: 'Eggetarian',
    difficulty: 'Hard',
    prepTimeMinutes: 25,
    cookTimeMinutes: 45,
    baseServings: 4,
    image: spinachStrataBakeImg,
    ingredients: [
      { name: 'Sourdough Bread', quantity: 6, unit: 'slices' },
      { name: 'Whole Milk', quantity: 350, unit: 'ml' },
      { name: 'Fresh Spinach', quantity: 200, unit: 'g' },
      { name: 'Roma Tomatoes', quantity: 3, unit: 'pieces' },
      { name: 'Eggs', quantity: 4, unit: 'pieces' },
      { name: 'Gruyere Cheese', quantity: 100, unit: 'g' },
    ],
    steps: [
      'Cube the sourdough bread and lightly toast so it absorbs custard without turning mushy.',
      'Sauté fresh spinach until excess moisture evaporates; slice Roma tomatoes thinly.',
      'Whisk whole milk, eggs, salt, pepper, and fresh herbs in a large bowl until smooth.',
      'Layer toasted sourdough, wilted spinach, tomatoes, and cheese inside a buttered baking dish, then pour over the custard.',
      'Rest 15 minutes and bake at 190°C for 40–45 minutes until puffed, set in the center, and deeply golden.',
    ],
  },
  // Everyday pantry-subset recipes so YumAi discovers rich 2-, 3-, 4+, and full-subset matches
  {
    id: 'demo_jeera_aloo',
    title: 'Classic Jeera Aloo & Onion',
    description:
      'Golden pan-roasted potato cubes tossed with caramelized onions and warm cumin—comforting in minutes using pantry staples.',
    cuisine: 'Indian',
    dietary: 'Vegan',
    difficulty: 'Easy',
    prepTimeMinutes: 8,
    cookTimeMinutes: 15,
    baseServings: 2,
    image: null,
    ingredients: [
      { name: 'Potato', quantity: 3, unit: 'pieces' },
      { name: 'Onion', quantity: 1, unit: 'pieces' },
    ],
    steps: [
      'Peel and cube the potatoes into bite-sized pieces and slice the onion thinly.',
      'Warm oil in a wide pan over medium heat and sauté sliced onions until soft and golden.',
      'Add cubed potatoes, salt, and turmeric or cumin if on hand, tossing to coat evenly.',
      'Cook covered on medium-low for 12–14 minutes, turning once until tender with crisp edges.',
      'Serve hot as a quick bowl or side dish.',
    ],
  },
  {
    id: 'demo_cheesy_bread_toastie',
    title: 'Golden Bread & Cheese Toastie',
    description:
      'Crisp golden toasted bread filled with bubbling melted cheese—the fastest pantry comfort snack.',
    cuisine: 'Continental',
    dietary: 'Vegetarian',
    difficulty: 'Easy',
    prepTimeMinutes: 3,
    cookTimeMinutes: 6,
    baseServings: 2,
    image: tuscanTartineImg,
    ingredients: [
      { name: 'Bread', quantity: 4, unit: 'slices' },
      { name: 'Cheese', quantity: 80, unit: 'g' },
    ],
    steps: [
      'Layer grated or sliced cheese generously between pairs of bread slices.',
      'Warm a skillet over medium-low heat and place sandwiches inside.',
      'Press lightly and toast 2–3 minutes per side until deeply golden and cheese melts through.',
      'Rest for 30 seconds, slice diagonally, and serve crisp.',
    ],
  },
  {
    id: 'demo_tomato_cheese_melt',
    title: 'Roasted Tomato & Cheese Melt',
    description:
      'Juicy sliced tomatoes layered under gooey melted cheese over crisp toasted bread.',
    cuisine: 'Italian',
    dietary: 'Vegetarian',
    difficulty: 'Easy',
    prepTimeMinutes: 5,
    cookTimeMinutes: 8,
    baseServings: 2,
    image: tomatoPanzanellaImg,
    ingredients: [
      { name: 'Bread', quantity: 2, unit: 'slices' },
      { name: 'Tomato', quantity: 2, unit: 'pieces' },
      { name: 'Cheese', quantity: 70, unit: 'g' },
    ],
    steps: [
      'Toast bread slices lightly so the base stays crisp beneath juicy tomatoes.',
      'Layer sliced tomatoes over each slice and season with a pinch of salt and pepper.',
      'Top evenly with cheese and toast covered in a pan or oven until melted and bubbly.',
      'Slice warm and serve immediately.',
    ],
  },
  {
    id: 'demo_capsicum_onion_stir_fry',
    title: 'Sweet Capsicum & Onion Skillet',
    description:
      'Quickly blistered capsicum ribbons tossed with sweet onions and jammy tomatoes for a vibrant everyday dish.',
    cuisine: 'Indian',
    dietary: 'Vegan',
    difficulty: 'Easy',
    prepTimeMinutes: 6,
    cookTimeMinutes: 10,
    baseServings: 2,
    image: null,
    ingredients: [
      { name: 'Capsicum', quantity: 2, unit: 'pieces' },
      { name: 'Onion', quantity: 1, unit: 'pieces' },
      { name: 'Tomato', quantity: 1, unit: 'pieces' },
    ],
    steps: [
      'Thinly slice capsicum and onion; dice the tomato roughly.',
      'Sauté onion over medium-high heat for 2 minutes until edges start browning.',
      'Add capsicum strips and toss briskly for 4 minutes until tender-crisp.',
      'Fold in diced tomato and salt, cooking 3 more minutes until glossy.',
    ],
  },
  {
    id: 'demo_potato_capsicum_hash',
    title: 'Crispy Potato, Capsicum & Onion Hash',
    description:
      'Savory golden skillet hash bringing together crisp potatoes, sweet capsicum, and tender onions.',
    cuisine: 'Continental',
    dietary: 'Vegan',
    difficulty: 'Easy',
    prepTimeMinutes: 8,
    cookTimeMinutes: 18,
    baseServings: 2,
    image: null,
    ingredients: [
      { name: 'Potato', quantity: 2, unit: 'pieces' },
      { name: 'Capsicum', quantity: 1, unit: 'pieces' },
      { name: 'Onion', quantity: 1, unit: 'pieces' },
    ],
    steps: [
      'Dice potatoes into small even cubes so they brown quickly.',
      'Cook potatoes in a hot lightly oiled skillet for 10 minutes, turning occasionally.',
      'Stir in diced onion and capsicum, cooking 6–8 more minutes until softened and caramelized.',
      'Season generously with salt and pepper and serve crisp from the skillet.',
    ],
  },
  {
    id: 'demo_mumbai_masala_toast',
    title: 'Loaded Veg Masala Cheese Toast',
    description:
      'Street-style toasted bread piled high with spiced potato, crisp capsicum, onion, juicy tomato, and melted cheese.',
    cuisine: 'Indian',
    dietary: 'Vegetarian',
    difficulty: 'Medium',
    prepTimeMinutes: 12,
    cookTimeMinutes: 10,
    baseServings: 2,
    image: null,
    ingredients: [
      { name: 'Bread', quantity: 4, unit: 'slices' },
      { name: 'Potato', quantity: 2, unit: 'pieces' },
      { name: 'Onion', quantity: 1, unit: 'pieces' },
      { name: 'Tomato', quantity: 1, unit: 'pieces' },
      { name: 'Capsicum', quantity: 1, unit: 'pieces' },
      { name: 'Cheese', quantity: 80, unit: 'g' },
    ],
    steps: [
      'Boil or microwave potatoes until tender, then mash lightly with salt.',
      'Spread mashed potato across bread slices and layer thin rings of onion, tomato, and capsicum.',
      'Top generously with grated cheese and toast covered over medium-low heat until crisp below and bubbly on top.',
      'Slice into triangles and serve warm.',
    ],
  },
  {
    id: 'demo_quick_spinach_omelette',
    title: 'Fluffy Spinach & Cheese Omelette',
    description:
      'Protein-rich café-style omelette folded over wilted spinach, sweet onions, and melted cheese.',
    cuisine: 'Continental',
    dietary: 'Eggetarian',
    difficulty: 'Easy',
    prepTimeMinutes: 5,
    cookTimeMinutes: 7,
    baseServings: 1,
    image: tomatoSpinachShakshukaImg,
    ingredients: [
      { name: 'Eggs', quantity: 2, unit: 'pieces' },
      { name: 'Fresh Spinach', quantity: 60, unit: 'g' },
      { name: 'Cheese', quantity: 35, unit: 'g' },
      { name: 'Onion', quantity: 0.5, unit: 'pieces' },
    ],
    steps: [
      'Whisk eggs with a pinch of salt and pepper until slightly frothy.',
      'Sauté finely chopped onion and spinach briefly in a small non-stick pan until softened.',
      'Pour in the whisked eggs and cook gently until almost set on top.',
      'Scatter cheese over one half, fold gently, rest 15 seconds, and plate warm.',
    ],
  },
  {
    id: 'demo_creamy_tomato_soup',
    title: 'Velvety Tomato & Turmeric Soup',
    description:
      'Silky slow-simmered tomato soup rounded with warm milk and golden turmeric—lovely alongside toasted sourdough.',
    cuisine: 'Continental',
    dietary: 'Vegetarian',
    difficulty: 'Easy',
    prepTimeMinutes: 8,
    cookTimeMinutes: 18,
    baseServings: 2,
    image: null,
    ingredients: [
      { name: 'Roma Tomatoes', quantity: 4, unit: 'pieces' },
      { name: 'Whole Milk', quantity: 200, unit: 'ml' },
      { name: 'Turmeric Powder', quantity: 0.25, unit: 'tsp' },
      { name: 'Sourdough Bread', quantity: 2, unit: 'slices' },
    ],
    steps: [
      'Simmer chopped Roma tomatoes with half a cup of water, turmeric, and salt for 12 minutes until completely soft.',
      'Blend smooth (or crush finely with a masher for a rustic soup).',
      'Return to low heat and whisk in whole milk until gently warmed and velvety—do not boil vigorously.',
      'Serve piping hot with toasted sourdough slices for dipping.',
    ],
  },
]
