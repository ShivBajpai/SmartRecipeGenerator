/**
 * Central navigation and page metadata for Smart Recipe Generator.
 * Keeping routes, labels, icons, and placeholder details in one file
 * ensures the Sidebar, Top Header, and pages stay in sync with no duplicate routes.
 */

export const SIDEBAR_NAV_SECTIONS = [
  {
    id: 'main',
    label: 'Kitchen',
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        path: '/',
        end: true,
        icon: 'dashboard',
        pageTitle: 'Dashboard',
      },
      {
        id: 'ingredients',
        label: 'My Ingredients',
        path: '/ingredients',
        icon: 'ingredients',
        pageTitle: 'My Ingredients',
      },
      {
        id: 'recipes',
        label: 'Generate Recipes',
        path: '/recipes',
        icon: 'recipes',
        pageTitle: 'Generate Recipes',
      },
      {
        id: 'assistant',
        label: 'Cooking Assistant',
        path: '/assistant',
        icon: 'assistant',
        pageTitle: 'Cooking Assistant',
      },
      {
        id: 'leftovers',
        label: 'Leftover Manager',
        path: '/leftovers',
        icon: 'leftovers',
        pageTitle: 'Leftover Manager',
      },
      {
        id: 'shopping-list',
        label: 'Shopping List',
        path: '/shopping-list',
        icon: 'shoppingList',
        pageTitle: 'Shopping List',
      },
    ],
  },
  {
    id: 'personal',
    label: 'Personal',
    items: [
      {
        id: 'favourites',
        label: 'Favourites',
        path: '/favourites',
        icon: 'favourites',
        pageTitle: 'Favourites',
      },
      {
        id: 'history',
        label: 'Cooking History',
        path: '/history',
        icon: 'history',
        pageTitle: 'Cooking History',
      },
      {
        id: 'settings',
        label: 'Settings',
        path: '/settings',
        icon: 'settings',
        pageTitle: 'Settings',
      },
    ],
  },
]

export const ALL_NAV_ITEMS = SIDEBAR_NAV_SECTIONS.flatMap((section) => section.items)

/**
 * Six core project module definitions (used by placeholder pages).
 */
export const MODULES = [
  {
    id: 'ingredients',
    number: '01',
    path: '/ingredients',
    navLabel: 'My Ingredients',
    title: 'Smart Ingredient Input',
    icon: 'ingredients',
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
    navLabel: 'Generate Recipes',
    title: 'AI Recipe Generator',
    icon: 'recipes',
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
    navLabel: 'Cooking Assistant',
    title: 'Smart Cooking Assistant',
    icon: 'assistant',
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
    navLabel: 'Leftover Manager',
    title: 'Leftover Food Manager',
    icon: 'leftovers',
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
    icon: 'shoppingList',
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
    path: '/',
    navLabel: 'Dashboard',
    title: 'User Dashboard',
    icon: 'dashboard',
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

/**
 * Metadata for the personal sidebar pages (reusing ModulePlaceholder).
 */
export const PERSONAL_PAGES = [
  {
    id: 'favourites',
    badgeLabel: 'Saved Collection',
    path: '/favourites',
    title: 'Favourite Recipes',
    icon: 'favourites',
    accent: 'apricot',
    summary:
      'Keep your most-loved generated recipes bookmarked here for quick access on busy days.',
    plannedFeatures: [
      'Save and remove favourite recipes with one click',
      'Organize bookmarked meals by cuisine or meal type',
      'Open saved dishes directly in the Cooking Assistant',
    ],
  },
  {
    id: 'history',
    badgeLabel: 'Activity Log',
    path: '/history',
    title: 'Cooking History',
    icon: 'history',
    accent: 'sage',
    summary:
      'Look back at recipes you recently viewed, generated, or cooked to repeat your best meals.',
    plannedFeatures: [
      'Timeline of previously cooked and viewed recipes',
      'Quickly regenerate or tweak past meal ideas',
      'Track ingredients you use most frequently',
    ],
  },
  {
    id: 'settings',
    badgeLabel: 'Preferences',
    path: '/settings',
    title: 'Account & Preferences',
    icon: 'settings',
    accent: 'sage',
    summary:
      'Manage your profile details, dietary preferences, allergies, and default cooking settings.',
    plannedFeatures: [
      'Dietary preferences (vegetarian, vegan, gluten-free, and more)',
      'Allergy and excluded-ingredient filters',
      'Preferred units, default servings, and profile settings',
    ],
  },
]
