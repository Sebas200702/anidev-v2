/**
 * Where the pieces of a body go. `catalog` blocks print nothing: the page
 * never repeats what the entry's own page shows.
 *
 * @module domains/news/components/article-body/blocks
 */
import type { NewsBlock } from '@news/types'

type TextBlock = Extract<NewsBlock, { type: 'paragraph' | 'heading' | 'list' }>

export type BodyPiece =
  | TextBlock
  | { type: 'trailer'; youtubeId: string }
  | { type: 'image'; url: string }

/** An image goes after every second paragraph that has text after it. */
const PARAGRAPHS_PER_IMAGE = 2

/** Drops what is not drawn here, and any second trailer (one player). */
const drawn = (body: NewsBlock[]): BodyPiece[] => {
  const trailer = body.find((block) => block.type === 'trailer')
  return body.filter(
    (block) =>
      block.type !== 'note' &&
      block.type !== 'catalog' &&
      (block.type !== 'trailer' || block === trailer)
  ) as BodyPiece[]
}

export const bodyPieces = (
  body: NewsBlock[],
  images: readonly string[]
): BodyPiece[] => {
  const pending = [...images]
  const total = body.filter((block) => block.type === 'paragraph').length
  let paragraphs = 0
  return drawn(body).flatMap((block): BodyPiece[] => {
    if (block.type !== 'paragraph') return [block]
    paragraphs += 1
    const isBetween = paragraphs < total
    const url =
      isBetween && paragraphs % PARAGRAPHS_PER_IMAGE === 0
        ? pending.shift()
        : undefined
    return url ? [block, { type: 'image', url }] : [block]
  })
}

export const bodyNotes = (body: NewsBlock[]): string[] =>
  body.flatMap((block) => (block.type === 'note' ? [block.text] : []))
