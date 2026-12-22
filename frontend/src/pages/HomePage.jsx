import { Link } from 'react-router-dom'
import Button from '../components/Button'
import {
  ArrowRightIcon,
  NavIcon,
  PlusIcon,
  SparklesIcon,
  UtensilsIcon,
} from '../components/Icons'
import { useFavourites } from '../hooks/useFavourites'
import { useIngredients } from '../hooks/useIngredients'
import { useRecentRecipes } from '../hooks/useRecentRecipes'
import { useShoppingList } from '../hooks/useShoppingList'
import RecipeImage from '../components/RecipeImage'
import {
  SAMPLE_DASHBOARD_SUMMARY,
  SAMPLE_USER_PROFILE,
} from '../utilities/sampleDashboardData'

const QUICK_LINKS = [
  {
    id: 'assistant',
    title: 'Cooking Assistant',
    description: 'Step-by-step help, substitutions, and serving scaling.',
    path: '/assistant',
    icon: 'assistant',
    accent: 'sage',
  },
  {
    id: 'leftovers',
    title: 'Leftover Manager',
    description: 'Track leftovers and keep an eye on upcoming dates.',
    path: '/leftovers',
    icon: 'leftovers',
    accent: 'apricot',
  },
  {
    id: 'history',
    title: 'Cooking History',
    description: 'Revisit dishes you previously explored or cooked.',
    path: '/history',
    icon: 'history',
    accent: 'sage',
  },
]

/**
 * Refined Dashboard landing page rendered at "/".
 * Ingredients count stays synchronized with local kitchen inventory.
 */
function HomePage() {
  const { ingredients, soonExpiringCount } = useIngredients()
  const { favourites } = useFavourites()
  const { recentRecipes } = useRecentRecipes()
  const { pendingCount: shoppingPendingCount, purchasedCount: shoppingPurchasedCount } =
    useShoppingList()
  const hasRecentRecipes = recentRecipes.length > 0

  const summaryCards = SAMPLE_DASHBOARD_SUMMARY.map((card) => {
    if (card.id === 'ingredients') {
      const count = ingredients.length
      return {
        ...card,
        value: count,
        caption:
          count === 0
            ? 'No items added yet'
            : soonExpiringCount > 0
              ? `${soonExpiringCount} with dates in ≤ 3 days`
              : 'Kitchen inventory synced',
      }
    }
    if (card.id === 'saved-recipes') {
      const count = favourites.length
      return {
        ...card,
        value: count,
        caption:
          count === 0
            ? 'Bookmark dishes you love'
            : count === 1
              ? '1 recipe bookmarked'
              : `${count} recipes bookmarked`,
      }
    }
    if (card.id === 'shopping-items') {
      return {
        ...card,
        value: shoppingPendingCount,
        caption:
          shoppingPendingCount === 0
            ? shoppingPurchasedCount > 0
              ? 'All items purchased!'
              : 'All stocked up for now'
            : shoppingPendingCount === 1
              ? '1 item left to buy'
              : `${shoppingPendingCount} items left to buy`,
      }
    }
    return card
  })

  return (
    <div className="space-y-7">
      {/* Editorial welcome hero */}
      <section className="rounded-3xl border border-sand bg-white p-6 shadow-[var(--shadow-card)] sm:p-8 lg:p-9">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-sage/15 bg-sage-light px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-sage-dark">
              <span className="h-1.5 w-1.5 rounded-full bg-sage" />
              Kitchen Dashboard
            </span>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-ink sm:text-[2.35rem] sm:leading-[1.15]">
              Welcome back, <span className="text-sage">{SAMPLE_USER_PROFILE.name}</span>.
            </h1>

            <p className="mt-2.5 text-sm leading-relaxed text-ink-muted sm:text-base">
              Keep your pantry organized, turn available ingredients into thoughtful meals,
              and stay ahead of what needs to be used next.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <Link to="/recipes">
                <Button variant="primary" size="lg">
                  <SparklesIcon className="h-4 w-4" />
                  <span>Generate Recipe</span>
                </Button>
              </Link>
              <Link to="/ingredients">
                <Button variant="outline" size="lg">
                  <PlusIcon className="h-4 w-4" />
                  <span>Manage Ingredients</span>
                </Button>
              </Link>
            </div>
          </div>

          <div className="hidden w-56 shrink-0 rounded-2xl border border-sand/80 bg-cream/75 p-5 text-center lg:block">
            <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-apricot-light text-apricot-dark">
              <UtensilsIcon className="h-6 w-6" />
            </span>
            <p className="mt-3 font-display text-base font-bold text-ink">
              Cook with what you have
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              {ingredients.length}{' '}
              {ingredients.length === 1 ? 'ingredient is' : 'ingredients are'} currently
              logged in your kitchen.
            </p>
          </div>
        </div>
      </section>

      {/* Summary cards */}
      <section aria-labelledby="summary-heading">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <h2 id="summary-heading" className="text-xl font-bold text-ink">
            Kitchen Summary
          </h2>
          <span className="text-xs font-medium text-ink-subtle">
            Local frontend preview
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {summaryCards.map((card) => {
            const isSage = card.accent === 'sage'
            const iconBoxClass = isSage
              ? 'bg-sage-light text-sage-dark'
              : 'bg-apricot-light text-apricot-dark'
            const linkColorClass = isSage ? 'text-sage-dark' : 'text-apricot-dark'

            return (
              <Link
                key={card.id}
                to={card.path}
                className="group flex flex-col rounded-2xl border border-sand bg-white p-5 shadow-[var(--shadow-card)] transition-all duration-150 hover:-translate-y-0.5 hover:border-sand-strong hover:shadow-[var(--shadow-card-hover)] focus:outline-none focus-visible:ring-4 focus-visible:ring-sage/20"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wider text-ink-subtle">
                      {card.label}
                    </p>
                    <p className="mt-2 font-display text-4xl font-bold leading-none text-ink">
                      {card.value}
                    </p>
                  </div>
                  <span
                    className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${iconBoxClass}`}
                  >
                    <NavIcon name={card.icon} className="h-5 w-5" />
                  </span>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-sand/60 pt-3 text-xs">
                  <span className="truncate text-ink-muted">{card.caption}</span>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 font-semibold ${linkColorClass}`}
                  >
                    View
                    <ArrowRightIcon className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Recently viewed recipes */}
      <section aria-labelledby="recent-recipes-heading">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="recent-recipes-heading" className="text-xl font-bold text-ink">
              Recently Viewed Recipes
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted sm:text-sm">
              Pick up where you left off with dishes you recently explored.
            </p>
          </div>
          <Link
            to="/history"
            className="inline-flex items-center gap-1 text-sm font-semibold text-sage hover:text-sage-dark"
          >
            <span>Full history</span>
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>

        {hasRecentRecipes ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recentRecipes.slice(0, 3).map((recipe) => (
              <Link
                key={recipe.id}
                to="/recipes"
                className="group flex flex-col overflow-hidden rounded-2xl border border-sand bg-white shadow-[var(--shadow-card)] transition-all duration-150 hover:-translate-y-0.5 hover:border-sand-strong hover:shadow-[var(--shadow-card-hover)]"
              >
                <div className="relative h-36 w-full overflow-hidden border-b border-sand/60">
                  <RecipeImage
                    src={recipe.image}
                    alt={recipe.title}
                    cuisine={recipe.cuisine}
                    className="transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-4">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-ink-subtle">
                    <span>{recipe.cuisine}</span>
                    <span aria-hidden="true">·</span>
                    <span>{(recipe.prepTimeMinutes || 0) + (recipe.cookTimeMinutes || 0)} min</span>
                  </div>
                  <h3 className="mt-1 font-display text-base font-bold text-ink line-clamp-1 group-hover:text-sage-dark">
                    {recipe.title}
                  </h3>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-sand-strong/70 bg-white px-6 py-10 text-center shadow-[var(--shadow-card)] sm:px-10">
            <span className="mx-auto inline-flex h-13 w-13 items-center justify-center rounded-2xl bg-sage-light text-sage-dark">
              <UtensilsIcon className="h-6 w-6" />
            </span>

            <h3 className="mt-4 text-lg font-bold text-ink">
              No recently viewed recipes yet
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-ink-muted">
              Once you generate and open recipes based on your kitchen ingredients, they
              will appear here for quick access.
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <Link to="/recipes">
                <Button variant="secondary">
                  <SparklesIcon className="h-4 w-4" />
                  <span>Generate Your First Recipe</span>
                </Button>
              </Link>
              <Link to="/ingredients">
                <Button variant="outline">Open My Ingredients</Button>
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Quick access */}
      <section aria-labelledby="quick-access-heading">
        <h2 id="quick-access-heading" className="mb-3.5 text-xl font-bold text-ink">
          Quick Kitchen Tools
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {QUICK_LINKS.map((item) => {
            const isSage = item.accent === 'sage'
            const iconBoxClass = isSage
              ? 'bg-sage-light text-sage-dark'
              : 'bg-apricot-light text-apricot-dark'

            return (
              <Link
                key={item.id}
                to={item.path}
                className="group flex items-start gap-3.5 rounded-2xl border border-sand bg-white p-5 shadow-[var(--shadow-card)] transition-all duration-150 hover:border-sand-strong hover:shadow-[var(--shadow-card-hover)] focus:outline-none focus-visible:ring-4 focus-visible:ring-sage/20"
              >
                <span
                  className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconBoxClass}`}
                >
                  <NavIcon name={item.icon} className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-[15px] font-bold text-ink transition-colors group-hover:text-sage-dark">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted sm:text-[13px]">
                    {item.description}
                  </p>
                </div>
              </Link>
            )
          })}
        </div>
      </section>
    </div>
  )
}

export default HomePage
