/**
 * Central list of the six main modules in Smart Recipe Generator.
 * Keeping routes and labels in one place makes the Navbar, Home page,
 * and placeholder pages easy to update as the project grows.
 */
export const MODULES = [
  {
    id: 'ingredients',
    number: '01',
    path: '/ingredients',
    navLabel: 'Ingredients',
    title: 'Smart Ingredient Input',
    accent: 'sage',
    summary:
      'Add the ingredients you have on hand through manual entry, category selection, or image upload.',
    plannedFeatures: [
      'Manual ingredient entry with quantity and unit',
      'Category selection (vegetables, grains, dairy, spices, and more)',
      'Ingredient image upload ready for backend detection',
    ],
  },
  {
    id: 'recipes',
    number: '02',
    path: '/recipes',
    navLabel: 'Recipes',
    title: 'AI Recipe Generator',
    accent: 'apricot',
    summary:
      'Discover recipe ideas tailored to your ingredients, preferred cuisine, dietary needs, and cooking time.',
    plannedFeatures: [
      'Filter suggestions by cuisine and dietary preferences',
      'Set maximum preparation and cooking time',
      'Display backend-generated recipe cards and match details',
    ],
  },
  {
    id: 'assistant',
    number: '03',
    path: '/assistant',
    navLabel: 'Assistant',
    title: 'Smart Cooking Assistant',
    accent: 'sage',
    summary:
      'Cook with confidence using step-by-step guidance, ingredient substitutions, serving scaling, and chat help.',
    plannedFeatures: [
      'Step-by-step interactive cooking instructions',
      'Smart ingredient substitution suggestions',
      'Serving size adjustments and assistant chatbot interface',
    ],
  },
  {
    id: 'leftovers',
    number: '04',
    path: '/leftovers',
    navLabel: 'Leftovers',
    title: 'Leftover Food Manager',
    accent: 'apricot',
    summary:
      'Reduce food waste by tracking leftovers and keeping an eye on ingredients nearing their expiry date.',
    plannedFeatures: [
      'Log leftover meals and pantry items with expiry dates',
      'Highlight ingredients that should be used soon',
      'Quickly jump to recipe ideas for expiring items',
    ],
  },
  {
    id: 'shopping-list',
    number: '05',
    path: '/shopping-list',
    navLabel: 'Shopping List',
    title: 'Smart Shopping List',
    accent: 'sage',
    summary:
      'Spot missing ingredients for planned recipes and organize them into clean, reusable shopping lists.',
    plannedFeatures: [
      'Identify missing ingredients from selected recipes',
      'Create, check off, and edit shopping list items',
      'Group items neatly by grocery category',
    ],
  },
  {
    id: 'dashboard',
    number: '06',
    path: '/dashboard',
    navLabel: 'Dashboard',
    title: 'User Dashboard',
    accent: 'apricot',
    summary:
      'View your favourite recipes, cooking history, dietary preferences, and current kitchen inventory in one place.',
    plannedFeatures: [
      'Saved favourite recipes and recent cooking history',
      'Personal dietary and cuisine preferences',
      'Overview of your current kitchen inventory',
    ],
  },
]
