/**
 * The revision stamped on `/media` picture URLs.
 *
 * @module shared/utils/media-revision
 * @remarks
 * Bump it to make browsers and edges drop every copy they hold: the URL of
 * each picture changes at once. `/media` ignores the value when it resolves a
 * picture, so URLs without it keep working.
 */
export const MEDIA_REVISION = '2'

/** `/media/anime/1/poster?w=96` → `…?w=96&r=2`. */
export const withMediaRevision = (url: string): string =>
  `${url}${url.includes('?') ? '&' : '?'}r=${MEDIA_REVISION}`

/** Whether a request names a revision this build never emits. */
export const isStaleMediaRevision = (revision?: string): boolean =>
  revision !== undefined && revision !== MEDIA_REVISION
