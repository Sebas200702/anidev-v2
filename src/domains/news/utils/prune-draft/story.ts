/**
 * What code doubts in one story's draft, and the draft without its doubtful
 * sentences. Only a draft that would then publish itself is cut.
 *
 * @module domains/news/utils/prune-draft/story
 */
import type { NewsDraft } from '@news/types'
import { graveIn, holdingIn } from '@news/utils/source-claims/grave'
import { namesOfStory } from '@news/utils/source-claims/names'
import type { StoryInput } from '@news/utils/story-input'
import { fallbackHeadline, unsupportedIn } from './faults'
import { piecesOf } from './pieces'
import { sectionsOf } from './sections'
import { pruneDraft } from './util'

/** @param pages - Paragraphs of the pages, `null` when none was read */
export const pruneStory = (
  whole: NewsDraft,
  story: StoryInput,
  pages: readonly string[] | null
) => {
  /** Grave, or denied of somebody: one of them holds the draft whole. */
  const holdingOf = (draft: NewsDraft) => {
    const { headings, prose } = sectionsOf(draft)
    // The template says nothing but the facts, however they sound.
    if (draft.composedBy === 'template') {
      return graveIn([...piecesOf([draft.title]), ...prose.flat()], story)
    }
    const given = pages ?? []
    return [
      ...holdingIn(piecesOf([draft.title]), story, given, true),
      ...headings.flatMap((text) => holdingIn([text], story, given, true)),
      ...prose.flatMap((texts) => holdingIn(texts, story, given)),
    ]
  }
  const faultsIn = (draft: NewsDraft) => [
    ...new Set([
      ...holdingOf(draft),
      // The template is built from the facts: no prose of it is in doubt.
      ...(pages && draft.composedBy !== 'template'
        ? unsupportedIn(draft, story, pages)
        : []),
    ]),
  ]
  const holding = holdingOf(whole)
  const isHeld = !story.main.isConfirmed || holding.length > 0
  return {
    faultsIn,
    /** Grave sentences and denials about somebody that nothing backs. */
    holding,
    /** A person reads it whole: its main claim or a grave sentence waits. */
    isHeld,
    /**
     * @param checkFlags - Those still open, which point at sentences too
     * @returns `null` when the draft has to be seen whole
     */
    without: (
      wrong: string[],
      checkFlags = whole.checkFlags,
      minWords = 0,
      /** The same draft, with sentences repaired. */
      draft = whole
    ): NewsDraft | null => {
      if (whole.composedBy !== 'model' || !story.main.isConfirmed) return null
      const pruned = pruneDraft({ ...draft, checkFlags }, wrong, {
        terms: story.main.terms,
        names: [story.work, story.subject],
        known: namesOfStory(story),
        headline: fallbackHeadline(story, pages),
        minWords,
      })
      return 'draft' in pruned ? pruned.draft : null
    },
  }
}
