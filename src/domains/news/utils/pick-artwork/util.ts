/**
 * The artwork of a new draft. Pure and deterministic; an editor can swap it.
 *
 * @module domains/news/utils/pick-artwork/util
 */
import type { NewsBlock } from '@news/types'

/** Best first, for the wide opening image. */
const OPENING = [
  'banner',
  'background',
  'screenshot',
  'image',
  'cover',
  'poster',
]
/** Posters and covers are not placed between paragraphs. */
const INLINE = new Set(['banner', 'background', 'screenshot', 'image'])

/** The order in which images would open an article. */
export const openingOrder = <T extends { id: number; type: string }>(
  images: T[]
): T[] =>
  [...images].sort(
    (a, b) => OPENING.indexOf(a.type) - OPENING.indexOf(b.type) || a.id - b.id
  )

const MAX_INLINE = 4

/** A `/media` URL names its stored file in `v`; without it, the URL does. */
const fileOf = (url: string) => /[?&]v=([^&]+)/.exec(url)?.[1] ?? url

/** The first of each file, in order. */
const distinct = <T extends { url: string }>(images: T[]): T[] =>
  [
    ...new Map(images.toReversed().map((i) => [fileOf(i.url), i])).values(),
  ].toReversed()

/**
 * @param paragraphs - Of the text: one inline image for every two
 */
export const pickArtwork = (
  images: { id: number; type: string; url: string }[],
  paragraphs: number
): NewsBlock[] => {
  const sorted = distinct(openingOrder(images))
  const [opening] = sorted
  if (!opening) return []
  const inline = sorted
    .slice(1)
    .filter((image) => INLINE.has(image.type))
    .slice(0, Math.min(MAX_INLINE, Math.floor(paragraphs / 2)))
  return [
    { type: 'artwork', place: 'opening', mediaId: opening.id },
    ...inline.map(({ id }): NewsBlock => ({
      type: 'artwork',
      place: 'inline',
      mediaId: id,
    })),
  ]
}
