/**
 * @module domains/music/services/music-provider-client/types
 * @remarks Result shape of a call to the scraper's music endpoints.
 */

/** Outcome of one POST to the music provider service. */
export type MusicProviderResult<T> =
  | { status: 'ok'; data: T }
  | { status: 'not-found' }
  | { status: 'disabled' }
  | { status: 'failed' }
