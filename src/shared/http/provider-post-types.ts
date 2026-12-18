/**
 * @module shared/http/provider-post-types
 * @remarks Result shape of one POST to the scraper provider service.
 */

/** Why a provider POST failed; `http_<status>` carries the response status. */
export type ProviderPostFailureReason = 'timeout' | 'network' | `http_${number}`

/** Outcome of one POST to the provider service; never thrown. */
export type ProviderPostResult<T> =
  | { status: 'ok'; data: T }
  | { status: 'not-found' }
  | { status: 'disabled' }
  | { status: 'failed'; reason: ProviderPostFailureReason }
