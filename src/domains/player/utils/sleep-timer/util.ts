/**
 * Pure rules of the sleep timer.
 *
 * @module domains/player/utils/sleep-timer/util
 * @remarks
 * A timed sleep warns for the last 30 s (the surface shows "Pausando en N s"
 * with "Cancelar") and fades the volume out over the last 20 s. The end-of-
 * track and end-of-queue modes never fade: they stop the advance instead.
 */
import { clientText } from '@shared/i18n/translate/client'
import { SLEEP_FADE_MS, SLEEP_WARNING_MS } from './constants'
import type { SleepMode, SleepStatus } from './types'

/** Timed mode that ends `minutes` after `now`. */
export const createTimedSleep = (minutes: number, now: number): SleepMode => ({
  kind: 'time',
  endsAt: now + minutes * 60_000,
})

/** Derives the phase, time left and volume multiplier at `now`. */
export const getSleepStatus = (mode: SleepMode, now: number): SleepStatus => {
  if (mode.kind !== 'time') return { phase: 'running', gain: 1 }
  const remainingMs = Math.max(0, mode.endsAt - now)
  if (remainingMs <= 0) return { phase: 'done', remainingMs, gain: 0 }
  if (remainingMs <= SLEEP_FADE_MS)
    return { phase: 'fading', remainingMs, gain: remainingMs / SLEEP_FADE_MS }
  if (remainingMs <= SLEEP_WARNING_MS)
    return { phase: 'warning', remainingMs, gain: 1 }
  return { phase: 'running', remainingMs, gain: 1 }
}

/**
 * Whether the track that just ended must stop the queue.
 *
 * @param isLastInQueue - No further track would play after this one
 */
export const shouldStopAtEnd = (
  mode: SleepMode | undefined,
  isLastInQueue: boolean
): boolean => {
  if (!mode) return false
  if (mode.kind === 'track') return true
  return mode.kind === 'queue' && isLastInQueue
}

/** `m:ss` countdown of the bar chip. */
export const formatSleepRemaining = (remainingMs: number): string => {
  const total = Math.ceil(Math.max(0, remainingMs) / 1000)
  const minutes = Math.floor(total / 60)
  return `${minutes}:${String(total % 60).padStart(2, '0')}`
}

/** Menu value / chip text of a mode. */
export const getSleepLabel = (
  mode: SleepMode | undefined,
  now: number
): string => {
  if (!mode) return clientText('Off')
  if (mode.kind === 'track') return clientText('End of track')
  if (mode.kind === 'queue') return clientText('End of queue')
  return formatSleepRemaining(mode.endsAt - now)
}
