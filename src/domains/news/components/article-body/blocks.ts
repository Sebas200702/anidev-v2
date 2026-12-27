/**
 * Where the pieces of a body go. `catalog` blocks print nothing: the page
 * never repeats what the entry's own page shows.
 *
 * @module domains/news/components/article-body/blocks
 */
import type { NewsBlock } from '@news/types'

export type TextBlock = Extract<
  NewsBlock,
  { type: 'paragraph' | 'heading' | 'list' }
>

export type BodyPiece =
  | TextBlock
  | { type: 'trailer'; youtubeId: string }
  | { type: 'image'; url: string }

/** Drops what is not drawn here, and any second trailer (one player). */
const drawn = (body: NewsBlock[]): BodyPiece[] => {
  const trailer = body.find((block) => block.type === 'trailer')
  return body.filter(
    (block) =>
      block.type !== 'note' &&
      block.type !== 'catalog' &&
      block.type !== 'artwork' &&
      (block.type !== 'trailer' || block === trailer)
  ) as BodyPiece[]
}

/**
 * The paragraphs to put the chosen images after: every second one first, then
 * the gaps in between, so no image an editor chose is left out.
 */
const imageSlots = (paragraphs: number, images: number): number[] => {
  const gaps = Array.from({ length: paragraphs - 1 }, (_, i) => i + 1)
  return [...gaps.filter((n) => n % 2 === 0), ...gaps.filter((n) => n % 2)]
    .slice(0, images)
    .sort((a, b) => a - b)
}

export const bodyPieces = (
  body: NewsBlock[],
  images: readonly string[]
): BodyPiece[] => {
  const pending = [...images]
  const total = body.filter((block) => block.type === 'paragraph').length
  const slots = imageSlots(total, images.length)
  const image = (url: string): BodyPiece => ({ type: 'image', url })
  let paragraphs = 0
  const pieces = drawn(body).flatMap((block): BodyPiece[] => {
    if (block.type !== 'paragraph') return [block]
    paragraphs += 1
    if (!slots.includes(paragraphs)) return [block]
    return [block, image(pending.shift() as string)]
  })
  // A text too short for its images ends with them.
  return [...pieces, ...pending.map(image)]
}

export const bodyNotes = (body: NewsBlock[]): string[] =>
  body.flatMap((block) => (block.type === 'note' ? [block.text] : []))
