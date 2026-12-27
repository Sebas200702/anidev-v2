/**
 * Variants of `/media` image URLs for the blur-up {@link Picture}.
 *
 * @module shared/utils/media-variant
 * @remarks
 * `/media` resizes on request (`w` 16–2048, `q` 1–100), so any of its
 * images has a tiny copy for the LQIP layer. URLs on other hosts have no
 * variants and come back unchanged — `Picture` then skips the blur.
 */

/**
 * Width and quality of the blurred placeholder: the smallest `/media`
 * accepts (`w` ≥ 16, `q` ≥ 1). It is drawn under a heavy blur, so detail
 * is wasted bytes; only the average colours matter.
 */
const LQIP_WIDTH = 16
const LQIP_QUALITY = 1

/**
 * Candidate widths of a responsive `/media` image. The browser picks the
 * smallest one covering the slot (`sizes` × device pixel ratio). Kept to eight
 * widths (all in `OPTIMIZE_WIDTH_BUCKETS`) so each image has a bounded number
 * of variants to optimize and cache.
 */
export const MEDIA_SRCSET_WIDTHS = [
  160, 320, 480, 640, 960, 1280, 1440, 1920,
] as const

/** Candidates up to `max` px: skips copies the source cannot fill. */
export const mediaWidthsUpTo = (max: number): number[] =>
  MEDIA_SRCSET_WIDTHS.filter((width) => width <= max)

/** WebP quality of the responsive candidates (service default is 75). */
const SRCSET_QUALITY = 70

const isMediaUrl = (url: string) => url.startsWith('/media/')

/** Sets query params on a `/media` URL, keeping the others (`source`, …). */
const withParams = (
  url: string,
  values: Record<string, number | string>
): string => {
  const [path, query = ''] = url.split('?')
  const params = new URLSearchParams(query)
  for (const [key, value] of Object.entries(values)) {
    params.set(key, String(value))
  }
  return `${path}?${params.toString()}`
}

/** `/media/character/9/image` → `/media/character/9/image?w=16&q=1`. */
export const toLqipUrl = (url: string): string => {
  if (!isMediaUrl(url)) return url
  return withParams(url, { w: LQIP_WIDTH, q: LQIP_QUALITY })
}

/** Title logo variant that reads on a light surface. */
export const toLightSurfaceUrl = (url: string): string =>
  isMediaUrl(url) ? withParams(url, { on: 'light' }) : url

/** Asks `/media` to fail, not stand in, when there is no picture. */
export const toNoStandInUrl = (url: string): string =>
  isMediaUrl(url) ? withParams(url, { fallback: 'none' }) : url

/** `/media/manga/2/cover/small` → `/media/manga/2/cover/large`. */
export const toLargeMediaUrl = (url: string): string =>
  isMediaUrl(url) ? url.replace(/\/small(?=$|\?)/, '/large') : url

/** `/media/anime/1/poster/small` → `…/small?w=96`: only the pixels drawn. */
export const toSizedMediaUrl = (url: string, width: number): string => {
  if (!isMediaUrl(url)) return url
  return withParams(url, { w: width })
}

/**
 * `srcset` of a `/media` image: one resized copy per candidate width.
 *
 * @returns The `srcset` value, or `undefined` for other hosts (no variants)
 * @example
 * ```typescript
 * toMediaSrcSet('/media/music/1/cover', [160, 320])
 * // '/media/music/1/cover?w=160&q=70 160w, /media/music/1/cover?w=320&q=70 320w'
 * ```
 */
export const toMediaSrcSet = (
  url: string,
  widths: readonly number[] = MEDIA_SRCSET_WIDTHS
): string | undefined => {
  if (!isMediaUrl(url)) return undefined
  return widths
    .map((w) => `${withParams(url, { w, q: SRCSET_QUALITY })} ${w}w`)
    .join(', ')
}

/** Slot of a portrait card in the entity grids (2–6 columns, ≤ 240 px). */
export const MEDIA_CARD_SIZES = '(min-width: 768px) 200px, 45vw'

/** Candidates of a portrait card: 240 px slot at up to 2x density. */
export const MEDIA_CARD_WIDTHS = [240, 320, 480] as const

/** Candidates of a small thumbnail (avatars, 56–72 px rows). */
export const MEDIA_THUMB_WIDTHS = [96, 160, 240] as const
