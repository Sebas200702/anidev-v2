/**
 * Timing instrumentation for the shared PostgreSQL pool and Redis client.
 *
 * @module lib/observability/request-timing/instrument
 * @remarks
 * Patches the lowest shared choke points once at client creation, so no
 * repository needs to know about timing. The wrappers never change what the
 * caller receives: outside a request the original result is returned
 * untouched, and inside one timing is attached as a side branch on the
 * original promise (both handlers, so it can never raise an unhandled
 * rejection) while the original object is returned. Non-thenable results
 * (e.g. `pg` Submittables) are returned as is and are not recorded.
 */
import { getRequestTiming, recordTiming } from './accumulator'
import type { TimingMetric } from './types'

type AnyFunction = (...args: unknown[]) => unknown

const isThenable = (value: unknown): value is PromiseLike<unknown> =>
  typeof (value as PromiseLike<unknown> | null)?.then === 'function'

const trackSettlement = (
  metric: TimingMetric,
  result: unknown,
  startedAt: number
): void => {
  if (!isThenable(result)) return
  const record = () => recordTiming(metric, performance.now() - startedAt)
  result.then(record, record)
}

const hasNoCallback = (args: unknown[]): boolean =>
  typeof args[args.length - 1] !== 'function'

const wrapMethod = (
  target: object,
  name: string,
  metric: TimingMetric,
  isTimed: (args: unknown[]) => boolean = () => true
): void => {
  const holder = target as Record<string, unknown>
  const original = holder[name]
  if (typeof original !== 'function') return
  holder[name] = function timed(this: unknown, ...args: unknown[]) {
    if (!getRequestTiming() || !isTimed(args)) {
      return (original as AnyFunction).apply(this, args)
    }
    const startedAt = performance.now()
    const result = (original as AnyFunction).apply(this, args)
    trackSettlement(metric, result, startedAt)
    return result
  }
}

const instrumentedClients = new WeakSet<object>()

const instrumentClient = (client: object): void => {
  if (instrumentedClients.has(client)) return
  instrumentedClients.add(client)
  wrapMethod(client, 'query', 'db', hasNoCallback)
}

/** Times `pool.query` and the `query` of clients handed out by `pool.connect`. */
export const instrumentPoolTiming = (pool: object): void => {
  wrapMethod(pool, 'query', 'db', hasNoCallback)
  const holder = pool as Record<string, unknown>
  const connect = holder.connect
  if (typeof connect !== 'function') return
  holder.connect = function connectTimed(this: unknown, ...args: unknown[]) {
    const result = (connect as AnyFunction).apply(this, args)
    // Side branch, attached before the caller's own handlers, so the client is
    // patched before it is used while the returned promise stays the original.
    if (isThenable(result)) {
      result.then(
        (client) => instrumentClient(client as object),
        () => {}
      )
    }
    return result
  }
}

/** Times every Redis command through `sendCommand`. */
export const instrumentRedisTiming = (redis: object): void => {
  wrapMethod(redis, 'sendCommand', 'cache')
}
