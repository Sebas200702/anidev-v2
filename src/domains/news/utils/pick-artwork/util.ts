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

export const pickArtwork = (
  images: { id: number; type: string }[]
): NewsBlock[] => {
  const sorted = [...images].sort(
    (a, b) => OPENING.indexOf(a.type) - OPENING.indexOf(b.type) || a.id - b.id
  )
  const [opening] = sorted
  if (!opening) return []
  const inline = sorted
    .slice(1)
    .filter((image) => INLINE.has(image.type))
    .slice(0, 2)
  return [
    { type: 'artwork', place: 'opening', mediaId: opening.id },
    ...inline.map(
      ({ id }): NewsBlock => ({ type: 'artwork', place: 'inline', mediaId: id })
    ),
  ]
}
