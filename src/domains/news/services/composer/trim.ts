/**
 * An article of a reading without the sentences that say something false or
 * nothing. One that still repeats its source after the edit stays, marked, for
 * a person to reword. No removed sentence is kept, logged or flagged.
 *
 * @module domains/news/services/composer/trim
 */
import type { PageArticle } from '@ai/agents/news-author'
import type { NewsCheckFlag } from '@news/types'
import { templateDraft } from '@news/utils/news-template'
import { cutsMain } from '@news/utils/prune-draft'
import { piecesOf } from '@news/utils/prune-draft/pieces'
import type { StoryInput } from '@news/utils/story-input'
import { type CutReason, unfitReader } from './unfit'

export interface Trimmed {
  article: PageArticle
  /** Of a premiere date or main claim that was cut, or a copied sentence. */
  flags: NewsCheckFlag[]
  /** Sentences of the body that went, by reason. */
  cuts: Partial<Record<CutReason, number>>
}

/** For a person: the sentence itself is stored nowhere. */
const LOST_MAIN: NewsCheckFlag = {
  kind: 'no-fact',
  text: 'The sentence that told the main claim was cut, and no other tells it',
  block: null,
}

const MIN_WORDS = 60

const wordsIn = (texts: string[]) =>
  texts.join(' ').split(/\s+/).filter(Boolean).length

/** @returns `null` when too much of the body is gone */
export const trimArticle = (
  story: StoryInput,
  written: PageArticle,
  sources: string[],
  denied: ReadonlyMap<string, string> = new Map()
): Trimmed | null => {
  const unfit = unfitReader(story, sources, denied)
  const dates = new Set<string>()
  const cuts: Partial<Record<CutReason, number>> = {}
  const seen = { all: [], kept: [], fallen: [], copied: [] } as Record<
    'all' | 'kept' | 'fallen' | 'copied',
    string[]
  >
  /** The sentences that stay; a copied run may also span two of them. */
  const clean = (
    text: string,
    block: NewsCheckFlag['block'],
    /** Whether the sentence before fell. */
    hasFallen = false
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
      for (const date of found.dates) dates.add(date)
      const isCopied = isBody && reason === 'copied'
      if (isCopied) seen.copied.push(piece)
      if (!reason || isCopied) kept.push(piece)
      else gone.push(piece)
      if (isCopied) own = []
      else if (!reason) own = [...own, piece]
      // Filler says nothing, so nothing points back at it.
      hasFallen = !!reason && !isCopied && reason !== 'filler'
      if (reason && !isCopied && isBody) {
        cuts[reason] = (cuts[reason] ?? 0) + 1
      }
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
  const isClean = (text: string, block: 'headline' | 'standfirst') =>
    !!text && clean(text, block).isWhole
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
      isClean(text, 'standfirst')
    ) ||
    ''
  const isMainCut = cutsMain(seen, told, {
    terms: story.main.terms,
    names: [story.work, story.subject],
  })
  const [total, fallen] = [seen.all.length, seen.all.length - seen.kept.length]
  // Cut down to too little to be an article: the next model is asked.
  const isLittle = isMainCut || wordsIn(seen.kept) < MIN_WORDS
  if (fallen && (total - fallen < 2 || (fallen * 3 > total && isLittle))) {
    return null
  }
  return {
    article: { headline, standfirst, body },
    cuts,
    flags: [
      ...[...dates].map((text) => ({
        kind: 'date' as const,
        text,
        block: null,
      })),
      ...(isMainCut ? [LOST_MAIN] : []),
      ...seen.copied.map((text) => ({
        kind: 'copied' as const,
        text,
        block: null,
      })),
    ],
  }
}
