/**
 * Fixed windows in the time zone of a provider.
 *
 * @module lib/ai/quota/window
 */
import type { QuotaLimit } from '@lib/ai/types'

/** Outlives the window only so Dragonfly can drop the key. */
export const TTL_SECONDS = {
  minute: 120,
  hour: 7_200,
  day: 172_800,
  month: 3_456_000,
} as const

/** Length of `YYYY-MM-DDTHH:mm` kept for each window. */
const LENGTH = { minute: 16, hour: 13, day: 10, month: 7 } as const

const formatters = new Map<string, Intl.DateTimeFormat>()

const formatter = (timeZone: string): Intl.DateTimeFormat => {
  const cached = formatters.get(timeZone)
  if (cached) return cached
  const created = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
  formatters.set(timeZone, created)
  return created
}

export const bucketOf = (
  window: QuotaLimit['window'],
  at: Date,
  timeZone = 'UTC'
): string => {
  const parts = Object.fromEntries(
    formatter(timeZone)
      .formatToParts(at)
      .map(({ type, value }) => [type, value])
  )
  const local = `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`
  return local.slice(0, LENGTH[window])
}
