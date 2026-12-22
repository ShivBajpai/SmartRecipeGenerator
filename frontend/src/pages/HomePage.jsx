import { useState } from 'react'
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
  UtensilsIcon,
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

/**
 * Personalized User Dashboard rendered at "/".
 * Heading: "Your Kitchen, Your Culinary Journey"
 * Every statistic and preview reads real live state from existing modules—
 * zero fabricated numbers or fake history.
 */
function HomePage() {
  const { profile, initials, preferences } = useUserProfile()
  const { ingredients, soonExpiringCount } = useIngredients()
  const { favourites, isFavourite, toggleFavourite } = useFavourites()
  const { completedSessions } = useCookingProgress()
  const { leftovers, statusCounts: leftoverStatusCounts } = useLeftovers()
  const { pendingCount: shoppingPendingCount, purchasedCount: shoppingPurchasedCount } =
    useShoppingList()
  const { recentRecipes, recordViewedRecipe } = useRecentRecipes()

  const [selectedRecipe, setSelectedRecipe] = useState(null)

  function handleOpenRecipe(recipe) {
    setSelectedRecipe(recipe)
    recordViewedRecipe(recipe)
  }

  const summaryCards = [
    {
      id: 'ingredients',
      label: 'Ingredients Ready',
      value: ingredients.length,
      caption:
        ingredients.length === 0
          ? 'No items added yet'
          : soonExpiringCount > 0
            ? `${soonExpiringCount} with dates ≤ 3 days`
            : 'Pantry inventory synced',
      path: '/ingredients',
      icon: 'ingredients',
      accent: 'sage',
    },
    {
      id: 'saved-recipes',
      label: 'Saved Recipes',
      value: favourites.length,
      caption:
        favourites.length === 0
          ? 'Bookmark dishes you love'
          : `${favourites.length} bookmarked`,
      path: '/favourites',
      icon: 'favourites',
      accent: 'apricot',
    },
    {
      id: 'cooked',
      label: 'Recipes Cooked',
      value: completedSessions.length,
      caption:
        completedSessions.length === 0
          ? 'Complete a dish in Assistant'
          : `${completedSessions.length} completed`,
      path: '/history',
      icon: 'history',
      accent: 'sage',
    },
    {
      id: 'shopping',
      label: 'Pending Shopping',
      value: shoppingPendingCount,
      caption:
        shoppingPendingCount === 0
          ? shoppingPurchasedCount > 0
            ? 'All items purchased!'
            : 'Nothing pending'
          : `${shoppingPendingCount} left to buy`,
      path: '/shopping-list',
      icon: 'shoppingList',
      accent: 'apricot',
    },
    {
      id: 'leftovers',
      label: 'Leftover Items',
      value: leftovers.length,
      caption:
        leftovers.length === 0
          ? 'Zero leftovers logged'
          : leftoverStatusCounts.soon > 0
            ? `${leftoverStatusCounts.soon} marked Use Soon`
            : 'Tracked in fridge',
      path: '/leftovers',
      icon: 'leftovers',
      accent: 'sage',
    },
  ]

  const hasActivePreferences =
    preferences.cuisine !== 'Any cuisine' ||
    preferences.dietary !== 'No preference' ||
    preferences.allergies?.length > 0

  return (
    <div className="space-y-8">
      {/* Personalized Editorial Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-sand bg-white p-6 shadow-[var(--shadow-card)] sm:p-8 lg:p-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-sage-light/80 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-28 h-56 w-56 rounded-full bg-apricot-light/70 blur-3xl"
        />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-sage/15 bg-sage-light px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-sage-dark">
                <span className="h-1.5 w-1.5 rounded-full bg-sage" />
                Welcome back, {profile.name}
              </span>
              {profile.cookingStyle && (
                <span className="rounded-full border border-sand bg-cream px-3 py-1 text-[11px] font-medium text-ink-muted">
                  {profile.cookingStyle}
                </span>
              )}
            </div>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-ink sm:text-[2.4rem] sm:leading-[1.12]">
              Your Kitchen, Your Culinary Journey
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-muted sm:text-base">
              Everything you love about cooking, all in one place.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <Link to="/recipes">
                <Button variant="primary" size="lg">
                  <SparklesIcon className="h-4 w-4" />
                  <span>Generate Recipes</span>
                </Button>
              </Link>
              <Link to="/settings">
                <Button variant="outline" size="lg">
                  <SettingsIcon className="h-4 w-4" />
                  <span>Edit Profile &amp; Preferences</span>
                </Button>
              </Link>
            </div>
          </div>

          {/* Profile snapshot card */}
          <div className="flex shrink-0 items-center gap-4 rounded-2xl border border-sand/80 bg-cream/75 p-4 lg:w-64 lg:flex-col lg:items-center lg:p-5 lg:text-center">
            {profile.avatarDataUrl ? (
              <img
                src={profile.avatarDataUrl}
                alt={profile.name}
                className="h-14 w-14 shrink-0 rounded-2xl object-cover border border-sand lg:h-16 lg:w-16"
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
                {profile.bio || `${preferences.skillLevel} home cook · ${preferences.servings} servings default`}
              </p>
              <Link
                to="/settings"
                className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-sage hover:text-sage-dark"
              >
                <span>Personalize</span>
                <ArrowRightIcon className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Active Preferences / Allergy Glance */}
      {hasActivePreferences && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sand bg-white px-5 py-3.5 text-xs shadow-[var(--shadow-card)]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-ink">Active Defaults:</span>
            {preferences.cuisine !== 'Any cuisine' && (
              <span className="rounded-full bg-sage-light px-2.5 py-0.5 font-semibold text-sage-dark">
                {preferences.cuisine}
              </span>
            )}
            {preferences.dietary !== 'No preference' && (
              <span className="rounded-full bg-sage-light px-2.5 py-0.5 font-semibold text-sage-dark">
                {preferences.dietary}
              </span>
            )}
            <span className="rounded-full bg-cream-dark px-2.5 py-0.5 font-medium text-ink-muted">
              {preferences.skillLevel}
            </span>
            {preferences.allergies?.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-danger-light px-2.5 py-0.5 font-semibold text-danger">
                <ShieldAlertIcon className="h-3 w-3" />
                Allergies: {preferences.allergies.join(', ')}
              </span>
            )}
          </div>
          <Link to="/settings" className="font-semibold text-sage hover:text-sage-dark">
            Update
          </Link>
        </div>
      )}

      {/* 5 Live Summary Cards */}
      <section aria-labelledby="summary-heading">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <h2 id="summary-heading" className="text-xl font-bold text-ink">
            Kitchen Summary
          </h2>
          <span className="text-xs font-medium text-ink-subtle">
            Live local browser data
          </span>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
          {summaryCards.map((card) => {
            const isSage = card.accent === 'sage'
            const iconBoxClass = isSage
              ? 'bg-sage-light text-sage-dark'
              : 'bg-apricot-light text-apricot-dark'
            return (
              <Link
                key={card.id}
                to={card.path}
                className="group flex flex-col rounded-2xl border border-sand bg-white p-4 shadow-[var(--shadow-card)] transition-all duration-150 hover:-translate-y-0.5 hover:border-sand-strong hover:shadow-[var(--shadow-card-hover)]"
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
                  <span className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconBoxClass}`}>
                    <NavIcon name={card.icon} className="h-5 w-5" />
                  </span>
                </div>
                <p className="mt-3 truncate border-t border-sand/60 pt-2.5 text-[11px] text-ink-muted">
                  {card.caption}
                </p>
              </Link>
            )
          })}
        </div>
      </section>

      {/* My Kitchen Overview */}
      <section
        aria-labelledby="kitchen-overview-heading"
        className="rounded-3xl border border-sand bg-white p-6 shadow-[var(--shadow-card)] sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="kitchen-overview-heading" className="text-xl font-bold text-ink">
              My Kitchen Overview
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted sm:text-sm">
              Live snapshot of your pantry, upcoming dates, leftovers, and shopping queue.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-sand/70 bg-cream/55 p-4">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sage-light text-sage-dark">
              <UtensilsIcon className="h-4 w-4" />
            </span>
            <p className="mt-2.5 font-display text-2xl font-bold text-ink">
              {ingredients.length}
            </p>
            <p className="text-xs text-ink-muted">Ingredients available</p>
          </div>

          <div className="rounded-2xl border border-sand/70 bg-cream/55 p-4">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-light text-amber">
              <CalendarIcon className="h-4 w-4" />
            </span>
            <p className="mt-2.5 font-display text-2xl font-bold text-ink">
              {soonExpiringCount}
            </p>
            <p className="text-xs text-ink-muted">Nearing entered use-by date</p>
          </div>

          <div className="rounded-2xl border border-sand/70 bg-cream/55 p-4">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-apricot-light text-apricot-dark">
              <LeftoversIcon className="h-4 w-4" />
            </span>
            <p className="mt-2.5 font-display text-2xl font-bold text-ink">
              {leftovers.length}
            </p>
            <p className="text-xs text-ink-muted">Current leftovers tracked</p>
          </div>

          <div className="rounded-2xl border border-sand/70 bg-cream/55 p-4">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sage-light text-sage-dark">
              <ShoppingListIcon className="h-4 w-4" />
            </span>
            <p className="mt-2.5 font-display text-2xl font-bold text-ink">
              {shoppingPendingCount}
            </p>
            <p className="text-xs text-ink-muted">Pending shopping items</p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-sand/70 pt-4">
          <Link to="/ingredients">
            <Button variant="outline" size="sm">
              <PlusIcon className="h-3.5 w-3.5 text-sage" />
              <span>My Ingredients</span>
            </Button>
          </Link>
          <Link to="/leftovers">
            <Button variant="outline" size="sm">
              <LeftoversIcon className="h-3.5 w-3.5 text-apricot" />
              <span>Leftover Food Manager</span>
            </Button>
          </Link>
          <Link to="/shopping-list">
            <Button variant="outline" size="sm">
              <ShoppingListIcon className="h-3.5 w-3.5 text-sage" />
              <span>Smart Shopping List</span>
            </Button>
          </Link>
          <Link to="/recipes">
            <Button variant="primary" size="sm">
              <SparklesIcon className="h-3.5 w-3.5" />
              <span>Recipe Generator</span>
            </Button>
          </Link>
        </div>
      </section>

      {/* Favourite Recipes Preview */}
      <section aria-labelledby="dash-fav-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="dash-fav-heading" className="text-xl font-bold text-ink">
              Favourite Recipes
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted sm:text-sm">
              Your bookmarked go-to meals.
            </p>
          </div>
          <Link
            to="/favourites"
            className="inline-flex items-center gap-1 text-sm font-semibold text-sage hover:text-sage-dark"
          >
            <span>View all</span>
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>

        {favourites.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {favourites.slice(0, 3).map((recipe, idx) => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe}
                isSaved={isFavourite(recipe.id)}
                onViewRecipe={handleOpenRecipe}
                onToggleFavourite={toggleFavourite}
                showMatchInfo={Number.isFinite(recipe.matchPercentage)}
                index={idx}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-sand-strong/70 bg-white px-6 py-9 text-center shadow-[var(--shadow-card)]">
            <p className="text-sm font-semibold text-ink">No favourite recipes yet</p>
            <p className="mt-1 text-xs text-ink-muted">
              Tap the heart icon on any generated recipe to save it here.
            </p>
          </div>
        )}
      </section>

      {/* Recently Cooked Recipes */}
      <section aria-labelledby="dash-cooked-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="dash-cooked-heading" className="text-xl font-bold text-ink">
              Recently Cooked Recipes
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted sm:text-sm">
              Meals you finished in the Smart Cooking Assistant.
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

        {completedSessions.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {completedSessions.slice(0, 3).map((session) => (
              <Link
                key={session.recipeId}
                to="/assistant"
                state={{ recipe: session.recipe }}
                className="group flex flex-col overflow-hidden rounded-2xl border border-sage/25 bg-white shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)]"
              >
                <div className="relative h-36 w-full overflow-hidden border-b border-sand/60">
                  <RecipeImage
                    src={session.recipe?.image}
                    alt={session.recipe?.title}
                    cuisine={session.recipe?.cuisine}
                  />
                  <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-sage px-2.5 py-0.5 text-[10.5px] font-semibold text-white">
                    <CheckCircleIcon className="h-3 w-3" />
                    Completed
                  </span>
                </div>
                <div className="p-4">
                  <p className="text-[11px] font-semibold text-ink-subtle">
                    {session.recipe?.cuisine} · {session.recipe?.difficulty}
                  </p>
                  <h3 className="mt-1 truncate font-display text-base font-bold text-ink group-hover:text-sage-dark">
                    {session.recipe?.title}
                  </h3>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-sand-strong/70 bg-white px-6 py-9 text-center shadow-[var(--shadow-card)]">
            <span className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-sage-light text-sage-dark">
              <ChefHatIcon className="h-5 w-5" />
            </span>
            <p className="mt-3 text-sm font-semibold text-ink">
              No completed dishes yet
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Finish a recipe in the Cooking Assistant to log it in your cooking journey.
            </p>
          </div>
        )}
      </section>

      {/* Recently Viewed Recipes */}
      <section aria-labelledby="recent-recipes-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="recent-recipes-heading" className="text-xl font-bold text-ink">
              Recently Viewed Recipes
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted sm:text-sm">
              Pick up where you left off with dishes you recently explored.
            </p>
          </div>
          <Link
            to="/recipes"
            className="inline-flex items-center gap-1 text-sm font-semibold text-sage hover:text-sage-dark"
          >
            <span>Explore recipes</span>
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>

        {recentRecipes.length > 0 ? (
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
                    <span>
                      {(recipe.prepTimeMinutes || 0) + (recipe.cookTimeMinutes || 0)} min
                    </span>
                  </div>
                  <h3 className="mt-1 truncate font-display text-base font-bold text-ink group-hover:text-sage-dark">
                    {recipe.title}
                  </h3>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-sand-strong/70 bg-white px-6 py-10 text-center shadow-[var(--shadow-card)]">
            <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-sage-light text-sage-dark">
              <UtensilsIcon className="h-6 w-6" />
            </span>
            <h3 className="mt-3 text-lg font-bold text-ink">
              No recently viewed recipes yet
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-xs text-ink-muted sm:text-sm">
              Generate and open recipes based on your kitchen ingredients to see them here.
            </p>
          </div>
        )}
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
