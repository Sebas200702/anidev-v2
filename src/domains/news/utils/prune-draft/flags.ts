/**
 * Which check flags point at a sentence.
 *
 * @module domains/news/utils/prune-draft/flags
 */
import type { NewsBlock, NewsCheckFlag, NewsDraft } from '@news/types'

/** These speak of no sentence: they hold as before. */
const OF_NO_SENTENCE = new Set(['source-conflict', 'fact-id', 'no-fact'])

export const pointsAt = (
  flag: NewsCheckFlag,
  block: NewsCheckFlag['block'],
  text: string
) =>
  flag.block === block &&
  !OF_NO_SENTENCE.has(flag.kind) &&
  flag.text !== '' &&
  text.toLowerCase().includes(flag.text.toLowerCase())

const textOf = (block?: NewsBlock) => {
  if (block?.type === 'list') return block.items.join(' ')
  return block && 'text' in block ? block.text : ''
}

interface Change {
  draft: NewsDraft
  isRetitled: boolean
  isEmptied: boolean
  /** The blocks that stay, with the index each had. */
  blocks: { block: NewsBlock; from: number }[]
}

const isGone = (
  flag: NewsCheckFlag,
  { draft, isRetitled, isEmptied, blocks }: Change
): boolean => {
  const { block } = flag
  if (block === null) return false
  if (block === 'headline') {
    return isRetitled && pointsAt(flag, block, draft.title)
  }
  if (block === 'standfirst') {
    return isEmptied && pointsAt(flag, block, draft.standfirst)
  }
  const left = textOf(blocks.find(({ from }) => from === block)?.block)
  const was = textOf(draft.body[block])
  return pointsAt(flag, block, was) && !pointsAt(flag, block, left)
}

/** The flags of what stayed, on the blocks where it is now. */
export const flagsLeft = (change: Change): NewsCheckFlag[] =>
  change.draft.checkFlags
    .filter((flag) => !isGone(flag, change))
    .map((flag) => {
      if (typeof flag.block !== 'number') return flag
      const at = change.blocks.findIndex(({ from }) => from === flag.block)
      return { ...flag, block: at < 0 ? null : at }
    })
