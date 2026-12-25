/**
 * The toast queue and its timers. No DOM here.
 *
 * @module shared/components/toaster/store
 */
import { getDuration, MAX_TOASTS } from './constants'
import { createCountdown } from './countdown'
import type { ToastEntry, ToastHold, ToastInput } from './types'

/** Reaches error monitoring like any uncaught error, without breaking the caller. */
const report = (error: unknown) => globalThis.reportError?.(error)

export const createToastStore = () => {
  let entries: readonly ToastEntry[] = []
  let sequence = 0
  const countdowns = new Map<string, ReturnType<typeof createCountdown>>()
  const holds = new Set<ToastHold>()
  const listeners = new Set<() => void>()

  const notify = () => {
    for (const listener of listeners) listener()
  }
  const stop = (id: string) => {
    countdowns.get(id)?.pause()
    countdowns.delete(id)
  }
  const find = (id: string) => entries.find((entry) => entry.id === id)

  const dismiss = (id: string) => {
    if (!find(id)) return
    stop(id)
    entries = entries.filter((entry) => entry.id !== id)
    if (entries.length === 0) holds.clear()
    notify()
  }

  /** Whether one more would take away an action or an error. */
  const wouldPushOut = (): boolean => {
    if (entries.length < MAX_TOASTS) return false
    const [oldest] = entries
    return Boolean(oldest?.action) || oldest?.kind === 'error'
  }

  const show = (input: ToastInput): string => {
    sequence += 1
    const id = input.id ?? `toast-${sequence}`
    if (input.isOptional && !find(id) && wouldPushOut()) return id
    const duration = getDuration(input)
    const entry: ToastEntry = { ...input, id, duration, revision: sequence }
    const next = find(id)
      ? entries.map((old) => (old.id === id ? entry : old))
      : [...entries, entry]
    stop(id)
    for (const old of next.slice(0, -MAX_TOASTS)) stop(old.id)
    entries = next.slice(-MAX_TOASTS)
    if (duration !== null) {
      const end = () => dismiss(id)
      countdowns.set(id, createCountdown(duration, end, holds.size > 0))
    }
    notify()
    return id
  }

  const pause = (hold: ToastHold) => {
    if (holds.has(hold)) return
    holds.add(hold)
    for (const countdown of countdowns.values()) countdown.pause()
    notify()
  }

  const resume = (hold: ToastHold) => {
    if (!holds.delete(hold)) return
    if (holds.size === 0) {
      for (const countdown of countdowns.values()) countdown.resume()
    }
    notify()
  }

  /** Closes the toast, then runs its action, once. */
  const run = (id: string) => {
    const action = find(id)?.action
    if (!action) return
    dismiss(id)
    // Called in the same task: some actions need the user's gesture.
    try {
      Promise.resolve(action.run()).catch(report)
    } catch (error) {
      report(error)
    }
  }

  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }

  return {
    show,
    dismiss,
    pause,
    resume,
    run,
    subscribe,
    items: () => entries,
    isPaused: () => holds.size > 0,
    remaining: (id: string) => countdowns.get(id)?.remaining(),
  }
}

export type ToastStore = ReturnType<typeof createToastStore>
