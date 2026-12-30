import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../components/Button'
import {
  ArrowRightIcon,
  CalendarIcon,
  CheckCircleIcon,
  ChefHatIcon,
  LeftoversIcon,
  NavIcon,
  PlusIcon,
  SettingsIcon,
  ShieldAlertIcon,
  ShoppingListIcon,
  SparklesIcon,
} from '../components/Icons'
import RecipeCard from '../components/RecipeCard'
import RecipeDetailModal from '../components/RecipeDetailModal'
import RecipeImage from '../components/RecipeImage'
import { useCookingProgress } from '../hooks/useCookingProgress'
import { useFavourites } from '../hooks/useFavourites'
import { useIngredients } from '../hooks/useIngredients'
import { useLeftovers } from '../hooks/useLeftovers'
import { useRecentRecipes } from '../hooks/useRecentRecipes'
import { useShoppingList } from '../hooks/useShoppingList'
import { useUserProfile } from '../hooks/useUserProfile'
import { discoverPantryRecipes } from '../services/recipeService'

/**
 * Redesigned YumAi Dashboard ("Let's make something delicious.").
 * Every KPI, suggestion, and reminder derives from real application data.
 */
function HomePage() {
  const { profile, initials, preferences } = useUserProfile()
  const { ingredients, soonExpiringCount } = useIngredients()
  const { favourites, isFavourite, toggleFavourite } = useFavourites()
  const { completedSessions } = useCookingProgress()
  const { leftovers, statusCounts: leftoverStatusCounts } = useLeftovers()
  const { pendingCount: shoppingPendingCount, purchasedCount: shoppingPurchasedCount } =
    useShoppingList()
  const { recordViewedRecipe } = useRecentRecipes()

  const [selectedRecipe, setSelectedRecipe] = useState(null)

  const pantryDiscovery = useMemo(
    () =>
      discoverPantryRecipes({
        ingredients,
        preferences,
        source: 'demo',
      }),
    [ingredients, preferences],
  )

  const featuredReadyRecipes = useMemo(() => {
    if (pantryDiscovery.ready.length > 0) return pantryDiscovery.ready.slice(0, 3)
    return pantryDiscovery.all.slice(0, 3)
  }, [pantryDiscovery])

  function handleOpenRecipe(recipe) {
    setSelectedRecipe(recipe)
    recordViewedRecipe(recipe)
  }

  const summaryCards = [
    {
      id: 'ingredients',
      label: 'Pantry Items',
      value: ingredients.length,
      caption: soonExpiringCount > 0 ? `${soonExpiringCount} nearing date` : 'Synced',
      path: '/ingredients',
      icon: 'ingredients',
      accent: 'sage',
    },
    {
      id: 'ready',
      label: 'Ready to Cook',
      value: pantryDiscovery.ready.length,
      caption: 'All ingredients on hand',
      path: '/recipes',
      icon: 'recipes',
      accent: 'apricot',
    },
    {
      id: 'saved-recipes',
      label: 'Favourites',
      value: favourites.length,
      caption: favourites.length === 1 ? '1 saved dish' : `${favourites.length} saved`,
      path: '/favourites',
      icon: 'favourites',
      accent: 'sage',
    },
    {
      id: 'cooked',
      label: 'Recipes Cooked',
      value: completedSessions.length,
      caption: 'Completed in Assistant',
      path: '/history',
      icon: 'history',
      accent: 'apricot',
    },
    {
      id: 'shopping',
      label: 'To Buy',
      value: shoppingPendingCount,
      caption: shoppingPendingCount === 0 && shoppingPurchasedCount > 0 ? 'All purchased' : 'Pending items',
      path: '/shopping-list',
      icon: 'shoppingList',
      accent: 'sage',
    },
  ]

  return (
    <div className="space-y-8">
      {/* Editorial YumAi Welcome Hero */}
      <section className="rounded-3xl border border-sand bg-white p-6 shadow-[var(--shadow-card)] sm:p-8 lg:p-9">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-sage/20 bg-sage-light px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-sage-dark">
                <span className="h-1.5 w-1.5 rounded-full bg-sage" />
                Welcome back, {profile.name}
              </span>
              {preferences.allergies?.length > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-danger/25 bg-danger-light px-2.5 py-0.5 text-[11px] font-semibold text-danger">
                  <ShieldAlertIcon className="h-3 w-3" />
                  Allergies noted
                </span>
              )}
            </div>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-ink sm:text-[2.55rem] sm:leading-[1.1]">
              Let&apos;s make something delicious.
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-muted sm:text-base">
              Your ingredients, your ideas, your next favourite meal.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <Link to="/recipes">
                <Button variant="primary" size="lg">
                  <SparklesIcon className="h-4 w-4" />
                  <span>Generate Recipes</span>
                </Button>
              </Link>
              <Link to="/assistant">
                <Button variant="outline" size="lg">
                  <ChefHatIcon className="h-4 w-4 text-sage" />
                  <span>Cooking Assistant</span>
                </Button>
              </Link>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-4 rounded-2xl border border-sand bg-cream-dark/65 p-4 lg:w-64 lg:flex-col lg:items-center lg:p-5 lg:text-center">
            {profile.avatarDataUrl ? (
              <img
                src={profile.avatarDataUrl}
                alt={profile.name}
                className="h-14 w-14 shrink-0 rounded-2xl border border-sand object-cover lg:h-16 lg:w-16"
              />
            ) : (
              <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-sage-light font-display text-xl font-bold text-sage-dark lg:h-16 lg:w-16">
                {initials}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate font-display text-base font-bold text-ink">
                {profile.name}
              </p>
              <p className="mt-0.5 text-xs text-ink-muted line-clamp-2">
                {profile.bio || `${preferences.skillLevel} · ${preferences.dietary}`}
              </p>
              <Link
                to="/settings"
                className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-sage hover:text-sage-dark"
              >
                <SettingsIcon className="h-3 w-3" />
                <span>Preferences</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Live KPI Row */}
      <section aria-label="Kitchen summary">
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
          {summaryCards.map((card) => {
            const isSage = card.accent === 'sage'
            return (
              <Link
                key={card.id}
                to={card.path}
                className="group flex flex-col rounded-2xl border border-sand bg-white p-4 shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:border-sand-strong hover:shadow-[var(--shadow-card-hover)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                      {card.label}
                    </p>
                    <p className="mt-1.5 font-display text-3xl font-bold leading-none text-ink">
                      {card.value}
                    </p>
                  </div>
                  <span
                    className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      isSage
                        ? 'bg-sage-light text-sage-dark'
                        : 'bg-apricot-light text-apricot-dark'
                    }`}
                  >
                    <NavIcon name={card.icon} className="h-5 w-5" />
                  </span>
                </div>
                <p className="mt-3 truncate border-t border-sand/70 pt-2.5 text-[11px] text-ink-muted">
                  {card.caption}
                </p>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Pantry-based Ready-to-Cook Suggestions */}
      <section aria-labelledby="ready-pantry-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="ready-pantry-heading" className="text-xl font-bold text-ink">
              {pantryDiscovery.ready.length > 0
                ? 'Ready to Cook From Your Pantry'
                : 'Best Matches From Your Pantry'}
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted sm:text-sm">
              Computed automatically from your {ingredients.length} pantry items.
            </p>
          </div>
          <Link
            to="/recipes"
            className="inline-flex items-center gap-1 text-sm font-semibold text-sage hover:text-sage-dark"
          >
            <span>Explore all</span>
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>

        {featuredReadyRecipes.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredReadyRecipes.map((recipe, idx) => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe}
                isSaved={isFavourite(recipe.id)}
                onViewRecipe={handleOpenRecipe}
                onToggleFavourite={toggleFavourite}
                showMatchInfo
                index={idx}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-sand-strong bg-white px-6 py-10 text-center">
            <p className="text-sm font-semibold text-ink">Add ingredients to unlock suggestions</p>
            <p className="mt-1 text-xs text-ink-muted">
              Once your pantry has items, YumAi will automatically surface matches here.
            </p>
            <div className="mt-4">
              <Link to="/ingredients">
                <Button variant="primary" size="sm">
                  <PlusIcon className="h-3.5 w-3.5" />
                  <span>Add Ingredients</span>
                </Button>
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Leftover Reminders & Shopping List Overview */}
      <section className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col justify-between rounded-3xl border border-sand bg-white p-6 shadow-[var(--shadow-card)]">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="inline-flex items-center gap-2 text-lg font-bold text-ink">
                <LeftoversIcon className="h-5 w-5 text-apricot" />
                <span>Leftover Reminders</span>
              </h2>
              <span className="rounded-full bg-amber-light px-2.5 py-0.5 text-[11px] font-semibold text-amber">
                {leftoverStatusCounts.soon} Use Soon
              </span>
            </div>
            <p className="mt-2 text-sm text-ink-muted">
              {leftovers.length === 0
                ? 'No leftovers tracked yet.'
                : `Tracking ${leftovers.length} leftover ${leftovers.length === 1 ? 'item' : 'items'} — ${leftoverStatusCounts.soon} nearing entered date and ${leftoverStatusCounts.passed} past date.`}
            </p>
          </div>
          <div className="mt-5 flex items-center gap-2">
            <Link to="/leftovers">
              <Button variant="outline" size="sm">
                <CalendarIcon className="h-3.5 w-3.5 text-apricot" />
                <span>Manage Leftovers</span>
              </Button>
            </Link>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-sand bg-white p-6 shadow-[var(--shadow-card)]">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="inline-flex items-center gap-2 text-lg font-bold text-ink">
                <ShoppingListIcon className="h-5 w-5 text-sage" />
                <span>Shopping List Overview</span>
              </h2>
              <span className="rounded-full bg-sage-light px-2.5 py-0.5 text-[11px] font-semibold text-sage-dark">
                {shoppingPendingCount} To Buy
              </span>
            </div>
            <p className="mt-2 text-sm text-ink-muted">
              {shoppingPendingCount === 0 && shoppingPurchasedCount === 0
                ? 'Your shopping list is empty. Add missing ingredients straight from any recipe.'
                : `${shoppingPendingCount} pending and ${shoppingPurchasedCount} purchased items in your list.`}
            </p>
          </div>
          <div className="mt-5 flex items-center gap-2">
            <Link to="/shopping-list">
              <Button variant="outline" size="sm">
                <ShoppingListIcon className="h-3.5 w-3.5 text-sage" />
                <span>Open Shopping List</span>
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Recently Cooked & Favourites */}
      <section className="grid gap-6 lg:grid-cols-2">
        {/* Recently Cooked */}
        <div className="space-y-3 rounded-3xl border border-sand bg-white p-6 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-ink">Recently Cooked</h2>
            <Link to="/history" className="text-xs font-semibold text-sage hover:text-sage-dark">
              View all
            </Link>
          </div>

          {completedSessions.length > 0 ? (
            <div className="space-y-2.5">
              {completedSessions.slice(0, 3).map((session) => (
                <Link
                  key={session.recipeId}
                  to="/assistant"
                  state={{ recipe: session.recipe }}
                  className="flex items-center gap-3 rounded-2xl border border-sand/80 bg-cream-dark/45 p-2.5 transition-colors hover:border-sage/40"
                >
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-sand/60">
                    <RecipeImage
                      src={session.recipe?.image}
                      alt={session.recipe?.title}
                      cuisine={session.recipe?.cuisine}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-sm font-bold text-ink">
                      {session.recipe?.title}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {session.recipe?.cuisine} · {session.recipe?.difficulty}
                    </p>
                  </div>
                  <CheckCircleIcon className="mr-1 h-4 w-4 shrink-0 text-sage" />
                </Link>
              ))}
            </div>
          ) : (
            <p className="rounded-2xl border border-dashed border-sand bg-cream-dark/35 px-4 py-6 text-center text-xs text-ink-muted">
              Complete a dish in the Cooking Assistant to see your cooking history here.
            </p>
          )}
        </div>

        {/* Favourites */}
        <div className="space-y-3 rounded-3xl border border-sand bg-white p-6 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-ink">Favourite Recipes</h2>
            <Link to="/favourites" className="text-xs font-semibold text-sage hover:text-sage-dark">
              View all
            </Link>
          </div>

          {favourites.length > 0 ? (
            <div className="space-y-2.5">
              {favourites.slice(0, 3).map((recipe) => (
                <button
                  key={recipe.id}
                  type="button"
                  onClick={() => handleOpenRecipe(recipe)}
                  className="flex w-full items-center gap-3 rounded-2xl border border-sand/80 bg-cream-dark/45 p-2.5 text-left transition-colors hover:border-apricot/40 cursor-pointer"
                >
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-sand/60">
                    <RecipeImage
                      src={recipe.image}
                      alt={recipe.title}
                      cuisine={recipe.cuisine}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-sm font-bold text-ink">
                      {recipe.title}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {recipe.cuisine} · {recipe.dietary}
                    </p>
                  </div>
                  <ArrowRightIcon className="mr-1 h-4 w-4 shrink-0 text-ink-subtle" />
                </button>
              ))}
            </div>
          ) : (
            <p className="rounded-2xl border border-dashed border-sand bg-cream-dark/35 px-4 py-6 text-center text-xs text-ink-muted">
              Heart any recipe to keep quick links to your favourites right here.
            </p>
          )}
        </div>
      </section>

      <RecipeDetailModal
        recipe={selectedRecipe}
        isOpen={Boolean(selectedRecipe)}
        onClose={() => setSelectedRecipe(null)}
        isSaved={selectedRecipe ? isFavourite(selectedRecipe.id) : false}
        onToggleFavourite={toggleFavourite}
      />
    </div>
  )
}

export default HomePage
