/**
 * @module @music/errors
 * @remarks Barrel exports for music domain errors and factory helpers used by route
 * handlers and {@link musicService} when identifiers are invalid or records are missing.
 * @see {@link ./music-not-found-error} for missing-record errors
 * @see {@link ./music-invalid-id-error} for malformed route parameters
 * @example
 * ```typescript
 * import { musicNotFound, musicInvalidId } from '@music/errors'
 *
 * throw musicNotFound(42)
 * throw musicInvalidId('abc')
 * ```
 */

export { artistNotFound } from './artist-not-found-error'
export { MusicInvalidIdError, musicInvalidId } from './music-invalid-id-error'
export { MusicNotFoundError, musicNotFound } from './music-not-found-error'
