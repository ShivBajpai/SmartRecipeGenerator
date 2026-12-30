/**
 * Frontend-only demonstration substitution knowledge base.
 *
 * IMPORTANT:
 * Clearly separated from real backend API calls in cookingAssistantService.js.
 * Substitutions are approximate culinary suggestions—never guaranteed 1:1
 * equivalents—and are filtered to respect the recipe's dietary preference.
 */

export const SAMPLE_SUBSTITUTIONS = [
  {
    match: ['butter'],
    options: [
      {
        name: 'Olive oil',
        ratio: '3/4 tbsp per 1 tbsp butter',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Produces a lighter, slightly fruity finish without butter’s milk-fat richness.',
        limitation: 'Best for sautéing and roasting; may not mimic butter’s browning or structure in baking.',
      },
      {
        name: 'Ghee',
        ratio: '1:1 replacement',
        dietaryTags: ['Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Adds a deeper, nutty aroma and handles higher cooking heat well.',
        limitation: 'Not suitable for vegan diets because it is clarified dairy.',
      },
    ],
  },
  {
    match: ['ghee'],
    options: [
      {
        name: 'Neutral cooking oil (avocado or sunflower)',
        ratio: '1:1 replacement',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Keeps heat tolerance high with a milder, cleaner taste.',
        limitation: 'Misses ghee’s signature toasted, nutty aroma.',
      },
      {
        name: 'Unsalted butter',
        ratio: '1:1 replacement',
        dietaryTags: ['Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Similar rich dairy flavour for finishing warm bowls or tempering.',
        limitation: 'Lower smoke point—keep heat medium so milk solids do not burn.',
      },
    ],
  },
  {
    match: ['whole milk', 'milk'],
    options: [
      {
        name: 'Oat milk (unsweetened)',
        ratio: '1:1 replacement',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Gives a comparable creamy body with a subtle hint of sweetness.',
        limitation: 'Check that it is unsweetened and plain for savoury dishes.',
      },
      {
        name: 'Coconut milk (light or thinned)',
        ratio: '1:1 (dilute thick canned milk with 1/4 water)',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Creates rich, velvety sauces—especially pleasant in spiced Indian curries.',
        limitation: 'Adds a noticeable coconut note that may not suit classic Italian or custard bakes.',
      },
      {
        name: 'Unsweetened soy milk',
        ratio: '1:1 replacement',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Higher protein helps thicken sauces and savoury bakes fairly evenly.',
        limitation: 'Avoid boiling rapidly so it does not separate.',
      },
    ],
  },
  {
    match: ['lemon', 'lime'],
    options: [
      {
        name: 'White wine vinegar or apple cider vinegar',
        ratio: '1/2 tbsp per 1 tbsp citrus juice',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Provides bright acidity to balance rich sauces and grains.',
        limitation: 'Sharp without fresh citrus aroma—add gradually and taste.',
      },
      {
        name: 'Tamarind paste (diluted) or amchur',
        ratio: '1/2 tsp per 1 tbsp juice',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Earthy tang that fits Indian and rice-based dishes nicely.',
        limitation: 'Darkens light sauces slightly and changes the flavour profile.',
      },
    ],
  },
  {
    match: ['eggs', 'egg'],
    options: [
      {
        name: 'Flax egg (1 tbsp ground flax + 3 tbsp water)',
        ratio: '1 flax egg per 1 egg',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Acts as a gentle binder in baked dishes.',
        limitation: 'Cannot replace scrambled, poached, or custard-style eggs.',
      },
      {
        name: 'Silken tofu (blended)',
        ratio: '1/4 cup per 1 egg',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Contributes soft, moist texture in savoury bakes or scrambles.',
        limitation: 'Milder taste—season generously with turmeric and salt.',
      },
    ],
  },
  {
    match: ['olive oil'],
    options: [
      {
        name: 'Avocado or canola oil',
        ratio: '1:1 replacement',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Very similar coating and roasting behaviour with a milder taste.',
        limitation: 'Lacks extra-virgin olive oil’s peppery finish for raw salads.',
      },
    ],
  },
  {
    match: ['soy sauce'],
    options: [
      {
        name: 'Tamari',
        ratio: '1:1 replacement',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Nearly identical savoury umami depth (typically gluten-free).',
        limitation: 'Slightly richer—taste before adding extra salt.',
      },
      {
        name: 'Coconut aminos',
        ratio: '1 tbsp aminos + pinch of salt per 1 tbsp soy sauce',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Lighter, slightly sweeter glaze for fried rice or bowls.',
        limitation: 'Less salty than standard soy sauce.',
      },
    ],
  },
  {
    match: ['red wine vinegar'],
    options: [
      {
        name: 'Apple cider vinegar',
        ratio: '1:1 replacement',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Bright, lightly fruity acidity that works well in panzanella salads.',
        limitation: 'Slightly sweeter edge than wine vinegar.',
      },
      {
        name: 'Fresh lemon juice',
        ratio: '1:1 replacement',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Fresh, lively brightness over tomatoes and greens.',
        limitation: 'More citrus-forward; adjust salt slightly.',
      },
    ],
  },
  {
    match: ['mozzarella cheese', 'cheddar cheese', 'gruyere cheese', 'parmesan cheese', 'cheese'],
    options: [
      {
        name: 'Nutritional yeast + drizzle of olive oil',
        ratio: '2 tbsp per 50 g grated cheese',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Adds a toasted, nutty savoury note suitable for plant-based cooking.',
        limitation: 'Will not melt or stretch like dairy cheese.',
      },
      {
        name: 'Paneer (crumbled) or feta',
        ratio: '1:1 by weight',
        dietaryTags: ['Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Offers creamy richness and mild savoury contrast.',
        limitation: 'Softens when warmed but does not form gooey melted pulls.',
      },
    ],
  },
  {
    match: ['fresh spinach', 'spinach'],
    options: [
      {
        name: 'Baby kale or Swiss chard',
        ratio: '1:1 by weight',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Comparable leafy greens with slightly firmer bite.',
        limitation: 'Takes 2–3 extra minutes to soften in the pan.',
      },
      {
        name: 'Frozen spinach (thawed & squeezed dry)',
        ratio: '100 g thawed per 150 g fresh',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Very close colour and taste in curries, pastas, and bakes.',
        limitation: 'Softer texture—avoid in crisp raw salads.',
      },
    ],
  },
  {
    match: ['roma tomatoes', 'tomato'],
    options: [
      {
        name: 'Canned diced or crushed tomatoes',
        ratio: '1/2 cup per 2 medium tomatoes',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Often richer and saucier in cooked dishes and stews.',
        limitation: 'Not ideal for fresh salads or tartines where crispness matters.',
      },
      {
        name: 'Cherry tomatoes (halved)',
        ratio: '1 cup per 2 Roma tomatoes',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Sweeter, juicier pop when lightly blistered.',
        limitation: 'Releases slightly more juice during sautéing.',
      },
    ],
  },
  {
    match: ['basmati rice', 'rice'],
    options: [
      {
        name: 'Jasmine or long-grain white rice',
        ratio: '1:1 replacement',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Very close tenderness and cooking time.',
        limitation: 'Jasmine is slightly stickier and more floral.',
      },
      {
        name: 'Quinoa',
        ratio: '1:1 (adjust simmering liquid per package)',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Adds extra protein and a pleasant nutty chew.',
        limitation: 'Noticeably firmer texture; not suited to traditional kheer.',
      },
    ],
  },
  {
    match: ['sourdough bread', 'bread'],
    options: [
      {
        name: 'Ciabatta or country whole-wheat loaf',
        ratio: '1:1 by slice',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Sturdy crust holds up well to roasting, dipping, or soaking.',
        limitation: 'Milder flavour without sourdough’s gentle tang.',
      },
    ],
  },
  {
    match: ['garlic'],
    options: [
      {
        name: 'Garlic powder',
        ratio: '1/8 tsp per 1 fresh clove',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Delivers gentle roasted garlic warmth quickly.',
        limitation: 'Lacks sharp aroma; stir in slightly later so it does not scorch.',
      },
      {
        name: 'Finely chopped shallots',
        ratio: '1 tbsp per 2 cloves garlic',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Sweet, mellow aromatic foundation for sauces.',
        limitation: 'Less pungent than fresh garlic.',
      },
    ],
  },
  {
    match: ['scallions'],
    options: [
      {
        name: 'Chives or finely diced red onion',
        ratio: '1:1 by volume',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Chives give a delicate onion lift; red onion adds sharper crunch.',
        limitation: 'Use raw red onion sparingly if you prefer a mild garnish.',
      },
    ],
  },
  {
    match: ['turmeric powder', 'turmeric'],
    options: [
      {
        name: 'Mild curry powder',
        ratio: '1/2 tsp per 1/2 tsp turmeric',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Retains golden colour with warm spice notes.',
        limitation: 'Adds coriander/cumin aromatics not present in plain turmeric.',
      },
    ],
  },
  {
    match: ['sugar'],
    options: [
      {
        name: 'Jaggery or brown sugar',
        ratio: '1:1 replacement',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Deepens sweetness with warm caramel undertones—lovely in kheer.',
        limitation: 'Slightly darkens pale milk puddings.',
      },
      {
        name: 'Maple syrup',
        ratio: '3/4 cup per 1 cup sugar',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Clean liquid sweetness that dissolves smoothly.',
        limitation: 'Simmer briefly to maintain desired thickness.',
      },
    ],
  },
  {
    match: ['green cardamom'],
    options: [
      {
        name: 'Ground cinnamon + pinch of nutmeg',
        ratio: '1/4 tsp cinnamon per 2 pods',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Keeps desserts warmly spiced and aromatic.',
        limitation: 'Shifts flavour away from cardamom’s floral citrus note.',
      },
    ],
  },
  {
    match: ['penne pasta'],
    options: [
      {
        name: 'Rigatoni or fusilli',
        ratio: '1:1 by weight',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Holds creamy tomato sauce nicely inside ridges and spirals.',
        limitation: 'Check package instructions as cook time may vary by 1–2 minutes.',
      },
    ],
  },
  {
    match: ['yellow moong dal'],
    options: [
      {
        name: 'Red lentils (masoor dal)',
        ratio: '1:1 replacement',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Cooks down soft and creamy in almost the same timeframe.',
        limitation: 'Slightly earthier taste and warmer orange hue.',
      },
    ],
  },
  {
    match: ['black beans'],
    options: [
      {
        name: 'Kidney beans or pinto beans (cooked)',
        ratio: '1:1 replacement',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Delivers comparable hearty bite and protein in rice bowls.',
        limitation: 'Pinto beans mash more easily; kidney beans hold firmer shape.',
      },
    ],
  },
  {
    match: ['chicken thighs', 'chicken breast'],
    options: [
      {
        name: 'Firm tofu (pressed & cubed)',
        ratio: '1:1 by weight',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Soaks up spices and sauces when browned first.',
        limitation: 'Shorter cooking time and noticeably softer bite.',
      },
      {
        name: 'Paneer cubes',
        ratio: '1:1 by weight',
        dietaryTags: ['Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Rich, satisfying substitute in spiced curries like palak gravy.',
        limitation: 'Dairy-based—not suitable for vegan diets.',
      },
    ],
  },
  {
    match: ['flour tortillas'],
    options: [
      {
        name: 'Whole-wheat roti or corn tortillas',
        ratio: '1:1 replacement',
        dietaryTags: ['Vegan', 'Vegetarian', 'Eggetarian', 'Non-vegetarian'],
        impact: 'Toasts cleanly in a skillet for quick quesadilla-style folds.',
        limitation: 'Corn tortillas are smaller and less pliable—warm before folding.',
      },
    ],
  },
]
