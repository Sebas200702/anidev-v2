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
import type { StoryInput } from '@news/utils/story-input'
import type { Cut } from './ledger'
import { tellsClaim } from './main-news'
import { joinStray } from './orphans'
import { factSummaries, repeatsBody } from './summary'
import { cleaner } from './trim-clean'
import { trimFlags } from './trim-flags'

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
  denied: ReadonlyMap<string, string> = new Map(),
  /** The sources, a bare day with the year of its page. */
  dated = sources
): Trimmed | null => {
  const reader = cleaner(story, written, sources, denied, dated)
  const { clean, seen, dates, cuts, marked } = reader
  let isAfterCut = false
  const stray = new Set<PageArticle['body'][number]>()
  const parts = written.body.flatMap((part) => {
    const { subheading } = part
    // A heading starts anew.
    const cut = clean(part.text, 0, !subheading && isAfterCut)
    const { pieces, kept, isWhole, hasFallen } = cut
    isAfterCut = hasFallen
    seen.all.push(...pieces)
    seen.kept.push(...kept)
    seen.fallen.push(...cut.fallen)
    if (!kept.length) return []
    const isKept = !!subheading && clean(subheading, null).isWhole
    const text = isWhole ? part.text : kept.join(' ')
    const left = { ...part, subheading: isKept ? subheading : null, text }
    if (cut.fallen.length && kept.length === 1) stray.add(left)
    return [left]
  })
  const body = joinStray(
    parts,
    (part) => stray.has(part) && !part.subheading,
    (a, b) =>
      b.subheading
        ? null
        : {
            ...a,
            text: `${a.text} ${b.text}`,
            places: [...new Set([...a.places, ...b.places])],
          }
  )
  const isClean = (
    text: string,
    block: 'headline' | 'standfirst',
    isProbe = false
  ) => !!text && clean(text, block, false, isProbe).isWhole
  const isTitled = isClean(written.headline, 'headline')
  const headline = isTitled ? written.headline : templateDraft(story)?.title
  if (!headline) return null
  // What the writer's own words tell; the safe one below proves nothing.
  const summary = clean(written.standfirst, 'standfirst')
  const sound = summary.kept.join(' ')
  // One wrong sentence leaves the others, when they tell the news.
  const rest = tellsClaim(story, sound) ? sound : ''
  const told = summary.isWhole ? written.standfirst : rest
  // Else the verified facts: it never says a sentence of the body again.
  const isOwn = !!told && !repeatsBody(told, seen.kept)
  const standfirst = isOwn
    ? told
    : (factSummaries(story, headline, seen.kept).find((text) =>
        isClean(text, 'standfirst', true)
      ) ?? '')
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
