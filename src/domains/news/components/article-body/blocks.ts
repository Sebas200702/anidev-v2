/**
 * Where the pieces of a body go. A `catalog` block prints only when its data
 * is given.
 *
 * @module domains/news/components/article-body/blocks
 */
import type { NewsBlock } from '@news/types'
import type { ArticleSections } from '@news/services/news-sections'
import { sectionPiece, type SectionPiece } from './section'

export type TextBlock = Extract<
  NewsBlock,
  { type: 'paragraph' | 'heading' | 'list' }
>

export type BodyPiece =
  | TextBlock
  | { type: 'trailer'; youtubeId: string }
  | { type: 'image'; url: string }
  | SectionPiece

/** Drops what is not drawn here, any second trailer (one player) and list. */
const drawn = (body: NewsBlock[], sections: ArticleSections): BodyPiece[] => {
  const trailer = body.find((block) => block.type === 'trailer')
  const seen = new Set<string>()
  const stored = body.flatMap((block, from): BodyPiece[] => {
    if (block.type === 'note' || block.type === 'artwork') return []
    if (block.type === 'trailer') return block === trailer ? [block] : []
    if (block.type !== 'catalog') return [block]
    if (seen.has(block.section)) return []
    seen.add(block.section)
    return sectionPiece(block.section, sections, from)
  })
  // No block of the body asks for these: -1 is no index to remove.
  return [...stored, ...sectionPiece('works', sections, -1)]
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
  images: readonly string[],
  sections: ArticleSections = {}
): BodyPiece[] => {
  const pending = [...images]
  const total = body.filter((block) => block.type === 'paragraph').length
  const slots = imageSlots(total, images.length)
  const image = (url: string): BodyPiece => ({ type: 'image', url })
  let paragraphs = 0
  const pieces = drawn(body, sections).flatMap((block): BodyPiece[] => {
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
