import { useEffect, useState } from 'react'
import { SparklesIcon } from './Icons'

const LOADING_MESSAGES = [
  'Scanning your selected kitchen ingredients...',
  'Balancing flavours, cuisine styles, and cook times...',
  'Scaling ingredient quantities for your servings...',
  'Plating your personalised recipe suggestions...',
]

/**
 * Editorial loading state with rotating status messaging and shimmering
 * skeleton recipe cards while recipe suggestions are being prepared.
 */
function RecipeLoadingState() {
  const [messageIndex, setMessageIndex] = useState(0)

  useEffect(() => {
    const timer = window.setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % LOADING_MESSAGES.length)
    }, 650)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <section
      aria-live="polite"
      aria-busy="true"
      className="space-y-6 animate-fade-up"
    >
      <div className="flex flex-col items-center justify-center rounded-3xl border border-sage/20 bg-white px-6 py-8 text-center shadow-[var(--shadow-card)]">
        <span className="relative inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-sage-light text-sage-dark">
          <SparklesIcon className="h-6 w-6 animate-pulse" />
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-2xl border-2 border-sage/30 border-t-sage animate-spin"
          />
        </span>
        <h2 className="mt-4 text-xl font-bold text-ink">
          Crafting your recipe ideas...
        </h2>
        <p className="mt-1.5 text-sm text-ink-muted transition-opacity duration-300">
          {LOADING_MESSAGES[messageIndex]}
        </p>
      </div>

      {/* Shimmering skeleton cards */}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className="overflow-hidden rounded-3xl border border-sand bg-white shadow-[var(--shadow-card)]"
          >
            <div className="h-48 w-full animate-shimmer" />
            <div className="space-y-3 p-5">
              <div className="flex gap-2">
                <div className="h-5 w-16 rounded-full animate-shimmer" />
                <div className="h-5 w-20 rounded-full animate-shimmer" />
              </div>
              <div className="h-6 w-3/4 rounded-lg animate-shimmer" />
              <div className="space-y-1.5">
                <div className="h-3.5 w-full rounded animate-shimmer" />
                <div className="h-3.5 w-5/6 rounded animate-shimmer" />
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2">
                <div className="h-9 rounded-xl animate-shimmer" />
                <div className="h-9 rounded-xl animate-shimmer" />
                <div className="h-9 rounded-xl animate-shimmer" />
              </div>
              <div className="flex gap-2 pt-2">
                <div className="h-10 flex-1 rounded-xl animate-shimmer" />
                <div className="h-10 w-10 rounded-xl animate-shimmer" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

export default RecipeLoadingState
