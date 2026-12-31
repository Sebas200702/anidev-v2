/**
 * A draft in the runs of sentences a reader takes together: a heading starts
 * anew, and "he" of one speaks of nobody in another.
 *
 * @module domains/news/utils/prune-draft/sections
 */
import type { NewsDraft } from '@news/types'
import { piecesOf } from './pieces'

export interface Sections {
  headings: string[]
  /** The summary first. */
  prose: string[][]
}

export const sectionsOf = ({
  standfirst,
  body,
}: Pick<NewsDraft, 'standfirst' | 'body'>): Sections => {
  const headings: string[] = []
  const prose: string[][] = [piecesOf([standfirst]), []]
  for (const block of body) {
    if (block.type === 'heading') {
      headings.push(block.text)
      prose.push([])
    }
    if (block.type === 'paragraph')
      prose.at(-1)?.push(...piecesOf([block.text]))
    if (block.type === 'list') prose.at(-1)?.push(...piecesOf(block.items))
  }
  return { headings, prose: prose.filter((texts) => texts.length > 0) }
}
