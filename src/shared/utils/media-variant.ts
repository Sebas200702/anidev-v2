/**
 * Variants of `/media` image URLs for the blur-up {@link Picture}.
 *
 * @module shared/utils/media-variant
 * @remarks
 * `/media` resizes on request (`w` 16–2048, `q` 1–100), so any of its
 * images has a tiny copy for the LQIP layer. URLs on other hosts have no
 * variants and come back unchanged — `Picture` then skips the blur.
 */

/** Width and quality of the blurred placeholder. */
const LQIP_WIDTH = 24
const LQIP_QUALITY = 30

const isMediaUrl = (url: string) => url.startsWith('/media/')

/** Sets query params on a `/media` URL, keeping the others (`source`, …). */
const withParams = (url: string, values: Record<string, number>): string => {
  const [path, query = ''] = url.split('?')
  const params = new URLSearchParams(query)
  for (const [key, value] of Object.entries(values)) {
    params.set(key, String(value))
  }
  return `${path}?${params.toString()}`
}

/** `/media/character/9/image` → `/media/character/9/image?w=24&q=30`. */
export const toLqipUrl = (url: string): string => {
  if (!isMediaUrl(url)) return url
  return withParams(url, { w: LQIP_WIDTH, q: LQIP_QUALITY })
}

/** `/media/manga/2/cover/small` → `/media/manga/2/cover/large`. */
export const toLargeMediaUrl = (url: string): string =>
  isMediaUrl(url) ? url.replace(/\/small(?=$|\?)/, '/large') : url

/** `/media/anime/1/poster/small` → `…/small?w=96`: only the pixels drawn. */
export const toSizedMediaUrl = (url: string, width: number): string => {
  if (!isMediaUrl(url)) return url
  return withParams(url, { w: width })
}
