/**
 * Reserve before a call, correct after it.
 *
 * @module lib/ai/quota/ledger
 * @remarks
 * Every function rejects when Dragonfly is unreachable; a caller must not call
 * a provider without a reservation.
 */
import { randomUUID } from 'node:crypto'
import { storeCommand } from '@lib/ai/errors'
import type { UnitRates } from '@lib/ai/providers/types'
import type { AiUsage } from '@lib/ai/types'
import { redis } from '@lib/cache/client'
import { costOf } from './cost'
import { type Counter, countersOf, type QuotaTarget } from './counters'
import { ADJUST_SCRIPT, RESERVE_SCRIPT } from './scripts'
import { TTL_SECONDS } from './window'

export interface Reservation {
  /** Lets the correction run only once. */
  id: string
  /** Keys of the windows charged, so a late correction hits the same ones. */
  entries: (Counter & { cost: number })[]
  rates?: UnitRates
}

/** @returns `null` when any limit would be passed; nothing is charged then */
export const reserve = async (
  target: QuotaTarget,
  estimate: AiUsage,
  share = 1
): Promise<Reservation | null> => {
  const entries = countersOf(target, new Date(), share).map((counter) => ({
    ...counter,
    cost: costOf(counter.limit.unit, estimate, target.rates),
  }))
  const granted = await storeCommand(() =>
    redis.eval(
      RESERVE_SCRIPT,
      entries.length,
      ...entries.map(({ key }) => key),
      ...entries.flatMap(({ cost, limit }) => [
        cost,
        limit.max,
        TTL_SECONDS[limit.window],
      ])
    )
  )
  return granted === 1
    ? { id: randomUUID(), entries, rates: target.rates }
    : null
}

const adjust = async (
  { id, entries }: Reservation,
  next: (entry: Reservation['entries'][number]) => number
): Promise<void> => {
  await storeCommand(() =>
    redis.eval(
      ADJUST_SCRIPT,
      entries.length + 1,
      `ai:quota:done:${id}`,
      ...entries.map(({ key }) => key),
      ...entries.map((entry) => next(entry) - entry.cost)
    )
  )
}

/** Replaces the estimate with the real usage of the call. */
export const settle = (reservation: Reservation, actual: AiUsage) =>
  adjust(reservation, ({ limit }) =>
    costOf(limit.unit, actual, reservation.rates)
  )

/** Gives everything back: the call never reached the provider. */
export const release = (reservation: Reservation) =>
  adjust(reservation, () => 0)

/**
 * Smallest share left among the limits longer than a minute, from 0 to 1.
 */
export const remainingShare = async (
  target: QuotaTarget,
  share = 1
): Promise<number> => {
  const long = countersOf(target, new Date(), share).filter(
    ({ limit }) => limit.window !== 'minute'
  )
  if (long.length === 0) return 1
  const used = await storeCommand(() =>
    redis.mget(...long.map(({ key }) => key))
  )
  return Math.min(
    ...long.map(
      ({ limit }, i) =>
        Math.max(0, limit.max - Number(used[i] ?? 0)) / (limit.max || 1)
    )
  )
}
