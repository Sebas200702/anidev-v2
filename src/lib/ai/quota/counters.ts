/**
 * The counters a call touches: account limits plus model limits.
 *
 * @module lib/ai/quota/counters
 * @remarks
 * Keys are not namespaced by app origin: the provider account is shared.
 */
import type { ActiveModel } from '@lib/ai/providers/types'
import type { QuotaLimit } from '@lib/ai/types'
import { bucketOf } from './window'

export type QuotaTarget = Pick<
  ActiveModel,
  'provider' | 'model' | 'limits' | 'modelLimits' | 'timeZone' | 'rates'
>

export interface Counter {
  key: string
  limit: QuotaLimit
}

const SHARED = new Set<QuotaLimit['window']>(['day', 'month'])

/** A share lowers the day and month limits; short windows stay. */
const capped = (limit: QuotaLimit, share: number): QuotaLimit =>
  SHARED.has(limit.window)
    ? { ...limit, max: Math.floor(limit.max * share) }
    : limit

/** @param share - Part of each day and month limit the caller may fill */
export const countersOf = (
  target: QuotaTarget,
  at: Date,
  share = 1
): Counter[] => {
  const scoped = (scope: string, limits: readonly QuotaLimit[]) =>
    limits.map((limit) => ({
      key: `ai:quota:${scope}:${limit.unit}:${limit.window}:${bucketOf(limit.window, at, target.timeZone)}`,
      limit: capped(limit, share),
    }))
  return [
    ...scoped(target.provider, target.limits),
    ...scoped(`${target.provider}/${target.model}`, target.modelLimits),
  ]
}
