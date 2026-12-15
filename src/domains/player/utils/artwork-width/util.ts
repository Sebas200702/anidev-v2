/**
 * Asks the `/media` proxy for an image at a given width.
 *
 * @module domains/player/utils/artwork-width/util
 * @remarks Queue items carry the small artwork of the card they came from
 * (`?w=160`); a large surface such as the docked cover asks for more.
 * Other URLs are returned as they are.
 */

/** `url` with `w=width` when it is a same-origin `/media` image. */
export const withArtworkWidth = (
  url: string | undefined,
  width: number
): string | undefined => {
  if (!url?.startsWith('/media/')) return url
  const [path, query = ''] = url.split('?')
  const params = new URLSearchParams(query)
  params.set('w', String(width))
  return `${path}?${params.toString()}`
}
