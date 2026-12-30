import { useState } from 'react'
import { formatTimerSeconds } from '../utilities/cookingAssistantHelpers'
import Button from './Button'
import {
  BellIcon,
  PauseIcon,
  PlayIcon,
  RotateCcwIcon,
  TimerIcon,
} from './Icons'

const PRESET_MINUTES = [1, 2, 5, 10, 15]
const RING_RADIUS = 62
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

/**
 * Reusable drift-free cooking timer panel with SVG countdown ring,
 * Start/Pause/Resume/Reset controls, step duration loader, quick presets,
 * custom minutes input, and completion notification banner.
 */
function CookingTimer({ timer, stepDuration = null, stepNumber = 1 }) {
  const [customMinutes, setCustomMinutes] = useState('')
  const [customError, setCustomError] = useState('')

  const strokeOffset = RING_CIRCUMFERENCE * (1 - timer.progressFraction)
  const isRunning = timer.status === 'running'
  const isPaused = timer.status === 'paused'
  const isCompleted = timer.status === 'completed'

  function handleCustomSubmit(event) {
    event.preventDefault()
    const parsed = Number(customMinutes)
    if (!customMinutes.trim() || !Number.isFinite(parsed) || parsed <= 0 || parsed > 240) {
      setCustomError('Enter 1–240 minutes.')
      return
    }
    setCustomError('')
    timer.setDuration(Math.round(parsed * 60), `${parsed} min custom timer`, false)
    setCustomMinutes('')
  }

  return (
    <section
      aria-labelledby="cooking-timer-heading"
      className="rounded-3xl border border-sand bg-white p-5 shadow-[var(--shadow-card)] sm:p-6"
    >
      <div className="flex items-center justify-between gap-2">
        <h2
          id="cooking-timer-heading"
          className="inline-flex items-center gap-2 text-lg font-bold text-ink"
        >
          <TimerIcon className="h-5 w-5 text-apricot" />
          <span>Cooking Timer</span>
        </h2>
        <span
          className={[
            'rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
            isRunning
              ? 'bg-sage-light text-sage-dark'
              : isCompleted
                ? 'bg-apricot-light text-apricot-dark'
                : isPaused
                  ? 'bg-amber-light text-amber'
                  : 'bg-cream-dark text-ink-muted',
          ].join(' ')}
        >
          {isRunning
            ? 'Running'
            : isCompleted
              ? 'Done!'
              : isPaused
                ? 'Paused'
                : 'Ready'}
        </span>
      </div>

      {/* Completion alert banner */}
      {isCompleted && (
        <div
          role="alert"
          aria-live="assertive"
          className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-apricot/35 bg-apricot-light px-4 py-3 text-sm font-semibold text-apricot-dark animate-fade-up"
        >
          <span className="inline-flex items-center gap-2">
            <BellIcon className="h-4 w-4 shrink-0" />
            <span>
              Timer complete{timer.label ? ` — ${timer.label}` : ''}! Check your dish.
            </span>
          </span>
          <button
            type="button"
            onClick={timer.dismissCompletion}
            className="shrink-0 text-xs font-bold underline hover:opacity-80 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Circular countdown dial */}
      <div className="mt-5 flex flex-col items-center">
        <div className="relative flex h-40 w-40 items-center justify-center">
          <svg
            viewBox="0 0 150 150"
            className="h-full w-full -rotate-90"
            aria-hidden="true"
          >
            <circle
              cx="75"
              cy="75"
              r={RING_RADIUS}
              fill="none"
              stroke="#f1ece2"
              strokeWidth="10"
            />
            <circle
              cx="75"
              cy="75"
              r={RING_RADIUS}
              fill="none"
              stroke={isCompleted ? '#d96e3c' : '#3f6249'}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={strokeOffset}
              className="transition-[stroke-dashoffset] duration-300 ease-linear"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span
              className="font-display text-3xl font-bold tracking-tight text-ink tabular-nums"
              aria-live="off"
            >
              {formatTimerSeconds(timer.remainingSeconds)}
            </span>
            <span className="mt-1 max-w-[100px] truncate text-[11px] font-medium text-ink-subtle">
              {timer.label || `${Math.round(timer.durationSeconds / 60)} min set`}
            </span>
          </div>
        </div>

        {/* Primary timer controls */}
        <div className="mt-5 flex w-full items-center justify-center gap-2">
          {isRunning ? (
            <Button variant="secondary" size="md" onClick={timer.pause} className="flex-1">
              <PauseIcon className="h-4 w-4" />
              <span>Pause</span>
            </Button>
          ) : isPaused ? (
            <Button variant="primary" size="md" onClick={timer.resume} className="flex-1">
              <PlayIcon className="h-4 w-4" />
              <span>Resume</span>
            </Button>
          ) : (
            <Button variant="primary" size="md" onClick={timer.start} className="flex-1">
              <PlayIcon className="h-4 w-4" />
              <span>Start Timer</span>
            </Button>
          )}

          <Button
            variant="outline"
            size="md"
            onClick={timer.reset}
            aria-label="Reset timer"
          >
            <RotateCcwIcon className="h-4 w-4" />
            <span>Reset</span>
          </Button>
        </div>

        {/* One-tap step duration helper */}
        {stepDuration && (
          <button
            type="button"
            onClick={() =>
              timer.setDuration(
                stepDuration.seconds,
                `Step ${stepNumber} (${stepDuration.label})`,
                false,
              )
            }
            className="mt-3 w-full rounded-xl border border-sage/25 bg-sage-light/65 px-3 py-2 text-xs font-semibold text-sage-dark transition-colors hover:bg-sage-light cursor-pointer"
          >
            Load Step {stepNumber} duration: {stepDuration.label}
          </button>
        )}
      </div>

      {/* Quick presets */}
      <div className="mt-5 border-t border-sand/70 pt-4">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
          Quick presets
        </p>
        <div className="grid grid-cols-5 gap-1.5">
          {PRESET_MINUTES.map((mins) => (
            <button
              key={mins}
              type="button"
              onClick={() => timer.setDuration(mins * 60, `${mins} min`, false)}
              className="rounded-lg border border-sand bg-cream/60 py-1.5 text-xs font-semibold text-ink-muted transition-colors hover:border-sage/50 hover:bg-sage-light/40 hover:text-sage-dark cursor-pointer"
            >
              {mins}m
            </button>
          ))}
        </div>

        {/* Custom minutes input */}
        <form onSubmit={handleCustomSubmit} className="mt-3 flex items-center gap-2">
          <input
            type="number"
            min="1"
            max="240"
            step="any"
            value={customMinutes}
            onChange={(event) => {
              setCustomMinutes(event.target.value)
              if (customError) setCustomError('')
            }}
            placeholder="Custom mins..."
            aria-label="Custom timer duration in minutes"
            className="min-w-0 flex-1 rounded-xl border border-sand bg-cream/50 px-3 py-2 text-xs text-ink placeholder:text-ink-subtle focus:border-sage focus:bg-white focus:outline-none focus:ring-4 focus:ring-sage/15"
          />
          <Button type="submit" variant="outline" size="sm">
            Set
          </Button>
        </form>
        {customError && (
          <p role="alert" className="mt-1.5 text-xs font-medium text-danger">
            {customError}
          </p>
        )}
      </div>

      <p className="mt-3 text-center text-[11px] text-ink-subtle">
        Timer tracks real clock time, so switching steps or pages won&apos;t affect accuracy.
      </p>
    </section>
  )
}

export default CookingTimer
