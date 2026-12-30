import { useCallback, useEffect, useRef, useState } from 'react'

export const COOKING_TIMER_STORAGE_KEY = 'srg_cooking_timer_v1'
const DEFAULT_DURATION_SECONDS = 5 * 60

function createDefaultTimerState() {
  return {
    durationSeconds: DEFAULT_DURATION_SECONDS,
    remainingSeconds: DEFAULT_DURATION_SECONDS,
    status: 'idle', // 'idle' | 'running' | 'paused' | 'completed'
    endTimeMs: null,
    label: '',
  }
}

function loadTimerState() {
  try {
    const raw = window.localStorage.getItem(COOKING_TIMER_STORAGE_KEY)
    if (!raw) return createDefaultTimerState()
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return createDefaultTimerState()

    // Reconcile running timer against real wall-clock time on reload/navigation
    if (parsed.status === 'running' && typeof parsed.endTimeMs === 'number') {
      const remaining = Math.max(0, Math.ceil((parsed.endTimeMs - Date.now()) / 1000))
      if (remaining <= 0) {
        return {
          ...parsed,
          remainingSeconds: 0,
          status: 'completed',
          endTimeMs: null,
        }
      }
      return {
        ...parsed,
        remainingSeconds: remaining,
      }
    }

    return {
      durationSeconds: Number(parsed.durationSeconds) || DEFAULT_DURATION_SECONDS,
      remainingSeconds:
        Number.isFinite(parsed.remainingSeconds)
          ? Math.max(0, parsed.remainingSeconds)
          : DEFAULT_DURATION_SECONDS,
      status: ['idle', 'running', 'paused', 'completed'].includes(parsed.status)
        ? parsed.status
        : 'idle',
      endTimeMs: null,
      label: typeof parsed.label === 'string' ? parsed.label : '',
    }
  } catch {
    return createDefaultTimerState()
  }
}

function persistTimerState(state) {
  try {
    window.localStorage.setItem(COOKING_TIMER_STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Ignore storage errors gracefully
  }
}

function playGentleChime() {
  try {
    // Respect the user's timer chime preference from Settings
    const rawSettings = window.localStorage.getItem('srg_app_settings_v1')
    if (rawSettings) {
      const parsed = JSON.parse(rawSettings)
      if (parsed && parsed.timerChime === false) return
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const notes = [523.25, 659.25, 783.99]
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      const startAt = ctx.currentTime + idx * 0.16
      gain.gain.setValueAtTime(0.001, startAt)
      gain.gain.exponentialRampToValueAtTime(0.11, startAt + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.55)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(startAt)
      osc.stop(startAt + 0.6)
    })
  } catch {
    // Audio playback may be blocked by browser policies; visual banner still notifies user
  }
}

/**
 * Drift-free wall-clock cooking timer persisted in localStorage.
 * Because remaining time is always derived from `endTimeMs - Date.now()`,
 * navigating between pages or interacting with controls never speeds it up or slows it down.
 */
export function useCookingTimer() {
  const [timer, setTimer] = useState(loadTimerState)
  const chimePlayedRef = useRef(false)

  const updateTimer = useCallback((updater) => {
    setTimer((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater
      persistTimerState(next)
      return next
    })
  }, [])

  // Poll wall-clock timestamp only while running
  useEffect(() => {
    if (timer.status !== 'running' || !timer.endTimeMs) return undefined

    const tick = () => {
      const remaining = Math.max(0, Math.ceil((timer.endTimeMs - Date.now()) / 1000))
      if (remaining <= 0) {
        updateTimer((prev) => ({
          ...prev,
          remainingSeconds: 0,
          status: 'completed',
          endTimeMs: null,
        }))
        if (!chimePlayedRef.current) {
          chimePlayedRef.current = true
          playGentleChime()
        }
      } else {
        setTimer((prev) =>
          prev.remainingSeconds === remaining
            ? prev
            : { ...prev, remainingSeconds: remaining },
        )
      }
    }

    tick()
    const intervalId = window.setInterval(tick, 250)
    return () => window.clearInterval(intervalId)
  }, [timer.status, timer.endTimeMs, updateTimer])

  const start = useCallback(() => {
    chimePlayedRef.current = false
    updateTimer((prev) => {
      const baseSeconds =
        prev.remainingSeconds > 0 ? prev.remainingSeconds : prev.durationSeconds
      return {
        ...prev,
        remainingSeconds: baseSeconds,
        status: 'running',
        endTimeMs: Date.now() + baseSeconds * 1000,
      }
    })
  }, [updateTimer])

  const pause = useCallback(() => {
    updateTimer((prev) => {
      if (prev.status !== 'running') return prev
      const remaining = prev.endTimeMs
        ? Math.max(0, Math.ceil((prev.endTimeMs - Date.now()) / 1000))
        : prev.remainingSeconds
      return {
        ...prev,
        remainingSeconds: remaining,
        status: 'paused',
        endTimeMs: null,
      }
    })
  }, [updateTimer])

  const resume = useCallback(() => {
    start()
  }, [start])

  const reset = useCallback(() => {
    chimePlayedRef.current = false
    updateTimer((prev) => ({
      ...prev,
      remainingSeconds: prev.durationSeconds,
      status: 'idle',
      endTimeMs: null,
    }))
  }, [updateTimer])

  const setDuration = useCallback(
    (seconds, label = '', autoStart = false) => {
      const safeSeconds = Math.max(5, Math.round(Number(seconds) || 60))
      chimePlayedRef.current = false
      updateTimer({
        durationSeconds: safeSeconds,
        remainingSeconds: safeSeconds,
        status: autoStart ? 'running' : 'idle',
        endTimeMs: autoStart ? Date.now() + safeSeconds * 1000 : null,
        label,
      })
    },
    [updateTimer],
  )

  const dismissCompletion = useCallback(() => {
    reset()
  }, [reset])

  const progressFraction =
    timer.durationSeconds > 0
      ? Math.max(0, Math.min(1, timer.remainingSeconds / timer.durationSeconds))
      : 0

  return {
    durationSeconds: timer.durationSeconds,
    remainingSeconds: timer.remainingSeconds,
    status: timer.status,
    label: timer.label,
    progressFraction,
    start,
    pause,
    resume,
    reset,
    setDuration,
    dismissCompletion,
  }
}
