/**
 * Marks a request whose page is missing something a failed load should have
 * brought, so it is not cached for long.
 *
 * @module lib/observability/load-failure/marker
 * @remarks
 * Keyed by the request timing context, so it is scoped to one request and a
 * no-op outside one. A {@link DomainError} is an answer ("no such record"),
 * not a failure.
 */
import { getRequestTiming } from '@lib/observability/request-timing'
import { DomainError } from '@shared/errors/app-error'

const failed = new WeakSet<object>()

/** @param reason - What the load threw */
export const markLoadFailure = (reason: unknown): void => {
  const request = getRequestTiming()
  if (request && !(reason instanceof DomainError)) failed.add(request)
}

/** Marks every real failure among settled loads. */
export const markRejected = (
  results: readonly PromiseSettledResult<unknown>[]
): void => {
  for (const result of results) {
    if (result.status === 'rejected') markLoadFailure(result.reason)
  }
}

/** @returns Whether a load of the current request failed */
export const hasLoadFailure = (): boolean => {
  const request = getRequestTiming()
  return !!request && failed.has(request)
}
