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

export const countersOf = (target: QuotaTarget, at: Date): Counter[] => {
  const scoped = (scope: string, limits: readonly QuotaLimit[]) =>
    limits.map((limit) => ({
      key: `ai:quota:${scope}:${limit.unit}:${limit.window}:${bucketOf(limit.window, at, target.timeZone)}`,
      limit,
    }))
  return [
    ...scoped(target.provider, target.limits),
    ...scoped(`${target.provider}/${target.model}`, target.modelLimits),
  ]
}
