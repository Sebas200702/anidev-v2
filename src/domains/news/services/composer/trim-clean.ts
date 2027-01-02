/**
 * Reads the texts of an article one by one, keeps the sentences that may stand
 * and remembers why each other one went or is marked.
 *
 * @module domains/news/services/composer/trim-clean
 */
import type { PageArticle } from '@ai/agents/news-author'
import type { NewsCheckFlag } from '@news/types'
import { piecesOf } from '@news/utils/prune-draft/pieces'
import { copiesSource } from '@news/utils/source-claims'
import type { StoryInput } from '@news/utils/story-input'
import type { Cut } from './ledger'
import { namesOf } from './names'
import { unlinked } from './orphans'
import { isFalse, type MarkReason, unfitReader } from './unfit'

export const cleaner = (
  story: StoryInput,
  written: PageArticle,
  sources: string[],
  denied: ReadonlyMap<string, string>,
  dated?: string[]
) => {
  const unfit = unfitReader(story, sources, denied, dated)
  const names = namesOf(story)
  const dates = new Set<string>()
  const cuts: Cut[] = []
  const marked = new Map<string, MarkReason>()
  const seen = { all: [], kept: [], fallen: [] } as Record<
    'all' | 'kept' | 'fallen',
    string[]
  >
  const tell = (
    piece: string,
    { reason, dates: given }: ReturnType<typeof unfit>,
    isGone: boolean,
    isTheirs: boolean
  ) => {
    if (!reason) return
    for (const date of given) dates.add(date)
    if (isGone) cuts.push({ reason, ...(!isTheirs && { text: piece }) })
    else if (!isFalse(reason)) marked.set(piece, reason)
  }
  /** The sentences that stay; a copied run may also span two of them. */
  const clean = (
    text: string,
    block: NewsCheckFlag['block'],
    /** Whether the sentence before fell. */
    hasFallen = false,
    /** Only to know whether the text may stand. */
    isProbe = false
  ) => {
    const pieces = piecesOf([text])
    const kept: string[] = []
    /** A copied run may span two of ours: a copy itself starts anew. */
    let own: string[] = []
    const isBody = typeof block === 'number'
    const [head, gone] = [
      [written.headline, written.standfirst],
      [...seen.fallen],
    ]
    const before = gone.length
    let isReworded = false
    for (const given of pieces) {
      const piece = isBody && hasFallen ? unlinked(given) : given
      isReworded ||= piece !== given
      const standing = [...head, ...seen.kept, ...kept]
      const args = [piece, block, own, hasFallen] as const
      const found = isBody ? unfit(...args, gone, standing) : unfit(...args)
      const { reason } = found
      const isCopied = reason === 'copied'
      const isTheirs = isCopied || copiesSource([piece], sources, names)
      // A headline of the page is never ours to show.
      hasFallen = !!reason && (isFalse(reason) || (isTheirs && !isBody))
      if (hasFallen) gone.push(piece)
      else kept.push(piece)
      if (isCopied) own = []
      else if (!hasFallen) own = [...own, piece]
      if (!isProbe) tell(piece, found, hasFallen, isTheirs)
    }
    const isWhole = kept.length === pieces.length
    return {
      pieces,
      kept,
      isWhole: isWhole && !isReworded,
      hasFallen,
      fallen: gone.slice(before),
    }
  }
  return { clean, seen, dates, cuts, marked }
}
