/**
 * The body without its doubtful sentences, and without those that follow one
 * and name nothing themselves.
 *
 * @module domains/news/utils/prune-draft/body
 */
import type { NewsBlock, NewsCheckFlag } from '@news/types'
import { pointsAt } from './flags'
import { losesItsName } from './introduced'
import { falls, isWrong, piecesOf } from './pieces'

export interface PrunedBody {
  /** With the index each block had. */
  blocks: { block: NewsBlock; from: number }[]
  kept: string[]
  fallen: string[]
  /** Every sentence in order, to find the lead. */
  all: string[]
}

/** Whether a sentence cannot stand after what went. */
export type LeansOn = (
  text: string,
  cut: { hasFallen: boolean; fallen: string[]; kept: string[] }
) => boolean

export const pruneBody = (
  body: NewsBlock[],
  wrong: ReadonlySet<string>,
  flags: NewsCheckFlag[],
  known: string[],
  /** In place of the strict rule: a sentence that names nothing goes. */
  leansOn?: LeansOn
): PrunedBody => {
  const out: PrunedBody = { blocks: [], kept: [], fallen: [], all: [] }
  let hasFallen = false
  const isFlagged = (from: number, text: string) =>
    isWrong(text, wrong) || flags.some((flag) => pointsAt(flag, from, text))
  const stays = (from: number) => (text: string) => {
    const isBad = isFlagged(from, text)
    hasFallen = leansOn
      ? isBad || leansOn(text, { ...out, hasFallen })
      : falls(text, isBad, hasFallen, known) ||
        losesItsName(text, out.fallen, out.kept, known)
    out.all.push(text)
    out[hasFallen ? 'fallen' : 'kept'].push(text)
    return !hasFallen
  }
  const paragraph = (
    block: Extract<NewsBlock, { type: 'paragraph' }>,
    from: number
  ) => {
    const pieces = piecesOf([block.text])
    const own = pieces.filter(stays(from))
    if (own.length === pieces.length) return block
    return own.length ? { ...block, text: own.join(' ') } : null
  }
  /** @returns The block without what fell, or `null` when nothing is left */
  const left = (block: NewsBlock, from: number): NewsBlock | null => {
    if (block.type === 'paragraph') return paragraph(block, from)
    if (block.type === 'list') {
      const items = block.items.filter(stays(from))
      return items.length ? { ...block, items } : null
    }
    if (block.type !== 'heading') return block
    hasFallen = false
    return isFlagged(from, block.text) ? null : block
  }
  body.forEach((block, from) => {
    const next = left(block, from)
    if (next) out.blocks.push({ block: next, from })
  })
  // A heading over nothing says nothing.
  const hasText = (at: number) =>
    ['paragraph', 'list'].includes(out.blocks[at + 1]?.block.type)
  out.blocks = out.blocks.filter(
    ({ block }, at) => block.type !== 'heading' || hasText(at)
  )
  return out
}
