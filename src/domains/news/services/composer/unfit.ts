/**
 * What code finds wrong with a sentence, whoever would review it: it is false,
 * repeats its source, tells nothing, or points at one that went.
 *
 * @module domains/news/services/composer/unfit
 */
import { givesDeadRole } from '@news/utils/deceased'
import { isFiller } from '@news/utils/filler'
import { copiedHeadline } from '@news/utils/headline-copied'
import { meaningFlags, tellsEventAsStart } from '@news/utils/news-meaning'
import { givesOtherDate } from '@news/utils/other-season'
import { copiesSource } from '@news/utils/source-claims'
import { graveIn } from '@news/utils/source-claims/grave'
import { isWrongTime } from '@news/utils/source-claims/relative-time'
import { without } from '@news/utils/source-claims/strip'
import { titlesOf } from '@news/utils/source-claims/titles'
import type { NewsCheckFlag } from '@news/types'
import type { StoryInput } from '@news/utils/story-input'
import { losesItsName } from '@news/utils/prune-draft/introduced'
import { OTHER_EPISODE } from '@news/utils/source-claims/episode-article'
import { OTHER_PART } from '@news/utils/source-claims/part-article'
import { namesOf } from './names'
import { isOrphan } from './orphans'
import { tellsOwnMaterial } from './own-material'
import { isSpeech } from './speech'

/** What a page or our catalog proves false, or a cut left without sense. */
type FalseReason = 'date' | 'catalog' | 'dead' | 'episode' | 'part' | 'orphan'
/** What a person has to reword: it stays, marked. */
export type MarkReason = 'time' | 'speech' | 'copied' | 'leans' | 'filler'
export type UnfitReason = FalseReason | MarkReason

const FALSE = new Set<UnfitReason>([
  'date',
  'catalog',
  'dead',
  'episode',
  'part',
  'orphan',
])
export const isFalse = (reason: UnfitReason): reason is FalseReason =>
  FALSE.has(reason)

/** It says nothing by itself once the sentence before it is gone. */
export const LEANS = new RegExp(
  [
    '^(?:He|She|It|They|His|Her|Its|Their|This|That|These|Those|Both|',
    'Another|The (?:film|series|work|show|project|director|author|',
    'creator|artist|actor|actress|singer|composer|writer|studio|',
    'company|publisher|band|group|duo|trio|pair|former|latter|other|',
    String.raw`same|two|character)s?)\b`,
  ].join(''),
  ''
)

/** @param denied - Sentences our catalog or a page contradicts, and why */
export const unfitReader = (
  story: StoryInput,
  sources: string[],
  denied: ReadonlyMap<string, string>,
  /** The same, a bare day with the year of its page. */
  dated = sources
) => {
  const names = namesOf(story)
  /** Time counted from today; a grave sentence is told as such. */
  const isStale = (piece: string) =>
    isWrongTime(without(piece, titlesOf(story)), story) &&
    !graveIn([piece], story).length

  return (
    piece: string,
    block: NewsCheckFlag['block'],
    /** Those kept before it: a copied run may span two. */
    kept: string[],
    /** Whether the one before went. */
    hasFallen: boolean,
    /** Every sentence that went. */
    fallen: readonly string[] = [],
    /** What stands before it, copied or not. */
    standing: readonly string[] = kept
  ): { reason: UnfitReason | null; dates: string[] } => {
    const dates = meaningFlags(story, piece, block)
      .filter((flag) => tellsEventAsStart(story, [flag]))
      .map(({ text }) => text)
    const reasonOf = (): UnfitReason | null => {
      const isOtherDate = [sources, dated].every((texts) =>
        givesOtherDate(piece, texts)
      )
      if (dates.length || isOtherDate) return 'date'
      const why = denied.get(piece)
      if (why !== undefined) {
        if (why === OTHER_PART) return 'part'
        return why === OTHER_EPISODE ? 'episode' : 'catalog'
      }
      if (isOrphan(piece, hasFallen, fallen, standing)) return 'orphan'
      if (isStale(piece)) return 'time'
      if (givesDeadRole(piece, sources)) return 'dead'
      if (isSpeech(without(piece, names))) return 'speech'
      if (hasFallen && LEANS.test(piece)) return 'leans'
      if (losesItsName(piece, fallen, standing, names)) return 'leans'
      const isTheirs =
        block === 'headline' && copiedHeadline(piece, sources, names)
      if (
        isTheirs ||
        copiesSource([[...kept, piece].join(' ')], sources, names)
      ) {
        return 'copied'
      }
      const isEmpty =
        isFiller(piece, titlesOf(story)) || tellsOwnMaterial(piece)
      return isEmpty ? 'filler' : null
    }
    return { reason: reasonOf(), dates }
  }
}
