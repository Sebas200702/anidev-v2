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

import { stampEntityRevision } from '@utils/entity-revision'

/** `/media/anime/1/poster?w=96` → `…?w=96&r=2`. */
export const withMediaRevision = (url: string): string =>
  stampEntityRevision(
    `${url}${url.includes('?') ? '&' : '?'}r=${MEDIA_REVISION}`
  )

/** Whether a request names a revision this build never emits. */
export const isStaleMediaRevision = (revision?: string): boolean =>
  revision !== undefined && revision !== MEDIA_REVISION

const MEDIA_URL = /^(?:https?:\/\/[^/?#]+)?\/media\//
const REVISION_PARAM = /^(?:r|v|e)=/

/**
 * The path to store or compare for a `/media` picture: the revisions are
 * stamped when a URL is emitted, so a stored one would carry an old one for
 * ever. Any other URL is returned as it is.
 */
export const toStoredMediaUrl = (url: string): string => {
  if (!MEDIA_URL.test(url)) return url
  const [path, query] = url.split('?', 2)
  if (query === undefined) return url
  const kept = query.split('&').filter((part) => !REVISION_PARAM.test(part))
  return kept.length > 0 ? `${path}?${kept.join('&')}` : `${path}`
}

/** The same rule for the artwork of every queued item. */
export const toStoredArtwork = <T extends object>(
  items: Record<string, T>
): Record<string, T> =>
  Object.fromEntries(
    Object.entries(items).map(([uid, item]) => {
      const { artworkUrl } = item as { artworkUrl?: unknown }
      return [
        uid,
        typeof artworkUrl === 'string'
          ? { ...item, artworkUrl: toStoredMediaUrl(artworkUrl) }
          : item,
      ]
    })
  )
