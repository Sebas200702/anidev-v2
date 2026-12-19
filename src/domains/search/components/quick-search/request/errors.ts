/**
 * Typed failure of the quick-search catalog requests.
 *
 * @module domains/search/components/quick-search/request/errors
 * @remarks
 * Runs in the browser, so it extends `Error` directly instead of the server
 * `AppError` hierarchy. Aborted requests keep rejecting with the platform
 * `AbortError` (callers check `error.name === 'AbortError'`); only a non-OK
 * answer or an All search where every catalog failed throws this one.
 */

/** A quick-search request that answered but could not be used. */
export class QuickSearchRequestError extends Error {
  /** HTTP status of the answer; `undefined` when it was OK but unusable. */
  readonly status?: number

  /**
   * @param message - Failure reason (the HTTP status for a non-OK answer)
   * @param status - HTTP status of the answer, when it was non-OK
   */
  constructor(message: string, status?: number) {
    super(message)
    this.name = 'QuickSearchRequestError'
    this.status = status
  }
}
