/**
 * An article of a reading without the sentences the page or our catalog prove
 * false. Whatever else is wrong with one after the edit stays, marked. What went
 * is told to the reviewer, but for words of a page.
 *
 * @module domains/news/services/composer/trim
 */
import type { PageArticle } from '@ai/agents/news-author'
import type { NewsCheckFlag } from '@news/types'
import { templateDraft } from '@news/utils/news-template'
import { cutsMain } from '@news/utils/prune-draft'
import { piecesOf } from '@news/utils/prune-draft/pieces'
import type { StoryInput } from '@news/utils/story-input'
import { copiesSource } from '@news/utils/source-claims'
import type { Cut } from './ledger'
import { namesOf } from './names'
import { trimFlags } from './trim-flags'
import { isFalse, type MarkReason, unfitReader } from './unfit'

export interface Trimmed {
  article: PageArticle
  /** Of a premiere date or main claim that was cut, or a sentence that stays. */
  flags: NewsCheckFlag[]
  /** Sentences that went, and why. */
  cuts: Cut[]
  /** Too much of the body is gone: another author is asked first. */
  isPoor: boolean
}

const MIN_WORDS = 60

const wordsIn = (texts: string[]) =>
  texts.join(' ').split(/\s+/).filter(Boolean).length

/** @returns `null` when nothing of the body is left */
export const trimArticle = (
  story: StoryInput,
  written: PageArticle,
  sources: string[],
  denied: ReadonlyMap<string, string> = new Map()
): Trimmed | null => {
  const unfit = unfitReader(story, sources, denied)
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
    for (const piece of pieces) {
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
    return { pieces, kept, isWhole, hasFallen }
  }
  let isAfterCut = false
  const body = written.body.flatMap((part) => {
    const { subheading } = part
    // A heading starts anew.
    const cut = clean(part.text, 0, !subheading && isAfterCut)
    const { pieces, kept, isWhole, hasFallen } = cut
    isAfterCut = hasFallen
    seen.all.push(...pieces)
    seen.kept.push(...kept)
    seen.fallen.push(...pieces.filter((piece) => !kept.includes(piece)))
    if (!kept.length) return []
    const isKept = !!subheading && clean(subheading, null).isWhole
    const text = isWhole ? part.text : kept.join(' ')
    return [{ ...part, subheading: isKept ? subheading : null, text }]
  })
  const isClean = (
    text: string,
    block: 'headline' | 'standfirst',
    isProbe = false
  ) => !!text && clean(text, block, false, isProbe).isWhole
  const isTitled = isClean(written.headline, 'headline')
  const headline = isTitled ? written.headline : templateDraft(story)?.title
  if (!headline) return null
  // What the writer's own words tell; the safe one below proves nothing.
  const told = isClean(written.standfirst, 'standfirst')
    ? written.standfirst
    : ''
  // Never empty: the verified facts, else a sentence that stayed.
  const standfirst =
    told ||
    [templateDraft(story)?.standfirst ?? '', ...seen.kept].find((text) =>
      isClean(text, 'standfirst', true)
    ) ||
    ''
  const isMainCut = cutsMain(seen, told, {
    terms: story.main.terms,
    names: [story.work, story.subject],
  })
  const [total, fallen] = [seen.all.length, seen.all.length - seen.kept.length]
  if (!seen.kept.length) return null
  const isLittle = isMainCut || wordsIn(seen.kept) < MIN_WORDS
  const isPoor =
    fallen > 0 && (total - fallen < 2 || (fallen * 3 > total && isLittle))
  return {
    article: { headline, standfirst, body },
    cuts,
    isPoor,
    flags: trimFlags({ dates, marked, isMainCut, isPoor }),
  }
}
