/**
 * @module @music/errors/artist-not-found-error
 * @remarks Domain error raised when an artist id has no row.
 */
import { DomainError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'

/**
 * Artist id that does not exist.
 *
 * @param id - Internal artist id
 * @returns A `DomainError` with code `MUSIC_NOT_FOUND` (artists share the
 * music catalog's 404 code, like the search cards)
 */
export const artistNotFound = (id: number) =>
  new DomainError(ErrorCodes.MUSIC_NOT_FOUND, 'Artist not found', { id })
