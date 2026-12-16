/**
 * Per-request timing accumulator backed by `AsyncLocalStorage`.
 *
 * @module lib/observability/request-timing/accumulator
 * @remarks
 * Outside a request context (scripts, startup) every function is a no-op, so
 * instrumented clients behave exactly as before.
 */
import { AsyncLocalStorage } from 'node:async_hooks'
import type { RequestTiming, TimingMetric } from './types'

const storage = new AsyncLocalStorage<RequestTiming>()

const createRequestTiming = (): RequestTiming => ({
  db: { ms: 0, count: 0 },
  cache: { ms: 0, count: 0 },
  startedAt: performance.now(),
})

/** Runs `fn` inside a fresh accumulator scoped to the current request. */
export const runWithRequestTiming = <T>(fn: () => T): T =>
  storage.run(createRequestTiming(), fn)

/** Accumulator of the current request, or `undefined` outside one. */
export const getRequestTiming = (): RequestTiming | undefined =>
  storage.getStore()

/** Adds one operation of `ms` milliseconds to `metric`; no-op outside a request. */
export const recordTiming = (metric: TimingMetric, ms: number): void => {
  const bucket = storage.getStore()?.[metric]
  if (!bucket) return
  bucket.ms += ms
  bucket.count += 1
}
