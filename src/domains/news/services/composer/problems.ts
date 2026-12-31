/**
 * What code finds wrong in one sentence of a draft, with the facts its fix
 * needs. Pure.
 *
 * @module domains/news/services/composer/problems
 */
import { givesDeadRole } from '@news/utils/deceased'
import { copiedHeadline } from '@news/utils/headline-copied'
import { meaningFlags, tellsEventAsStart } from '@news/utils/news-meaning'
import {
  datesOfEvent,
  givesOtherDate,
  seasonsIn,
} from '@news/utils/other-season'
import { copiedRun } from '@news/utils/source-claims'
import { graveIn } from '@news/utils/source-claims/grave'
import { isWrongTime } from '@news/utils/source-claims/relative-time'
import { without } from '@news/utils/source-claims/strip'
import { titlesOf } from '@news/utils/source-claims/titles'
import type { StoryInput } from '@news/utils/story-input'
import { lostSourceOf } from './attributed'
import { namesOf } from './names'
import { OWN_MATERIAL, tellsOwnMaterial } from './own-material'
import { type Planned, PLANNED } from './planned'
import { guessedPronouns } from './pronouns'

export const COPIED = 'copied from the page'

export interface Problem {
  reasons: string[]
  facts: string[]
  /** What our catalog holds: its dates may be given. */
  held: string[]
  mayHedge?: boolean
  mayCorrect?: boolean
  /** Words a fix may add, to name what was not named. */
  mayAdd?: number
  /** A copied headline: nothing of its wording is worth keeping. */
  mayRewrite?: boolean
}

/** @returns The finder of a story; `before` are the sentences kept before */
export const problemFinder = (
  story: StoryInput,
  pages: string[],
  /** Sentences our catalog denies, with what it holds. */
  denied: ReadonlyMap<string, string> = new Map(),
  /** The line that only plans what a sentence tells as done. */
  plannedOf: Planned = () => null
) => {
  const names = namesOf(story)

  /** @returns The headline of a page that the sentence copies, if any */
  const addCopies = (
    sentence: string,
    before: string[],
    isHeadline: boolean,
    add: (reason: string, given?: string[]) => void
  ) => {
    const run = copiedRun([[...before, sentence].join(' ')], pages, names)
    if (run) add(`${COPIED}: "${run.slice(0, 120)}"`)
    const theirs = isHeadline ? copiedHeadline(sentence, pages, names) : null
    if (theirs) {
      add(
        `${COPIED}, its headline: "${theirs.slice(0, 90)}". Write another headline, in sentence case`,
        [theirs]
      )
    }
    return theirs
  }

  return (
    sentence: string,
    before: string[],
    isHeadline = false
  ): Problem | null => {
    const reasons: string[] = []
    const facts: string[] = []
    let mayHedge = false
    let mayCorrect = false
    const add = (reason: string, given: string[] = []) => {
      reasons.push(reason)
      facts.push(...given)
    }
    const theirs = addCopies(sentence, before, isHeadline, add)
    const bare = without(sentence, titlesOf(story))
    if (isWrongTime(bare, story) && !graveIn([sentence], story).length) {
      add('counts time from today: drop the time phrase, add no date')
    }
    if (givesOtherDate(sentence, pages)) {
      mayCorrect = true
      add('a date the page does not give', [
        ...pages.flatMap(seasonsIn),
        ...datesOfEvent(sentence, pages),
      ])
    }
    if (tellsOwnMaterial(sentence)) add(OWN_MATERIAL)
    const held = denied.get(sentence)
    if (held) {
      mayCorrect = true
      add('our catalog holds another value', [held])
    }
    const plan = plannedOf(sentence)
    if (plan) {
      mayHedge = true
      add(PLANNED, [plan])
    }
    const source = lostSourceOf(sentence, pages)
    if (source) {
      mayHedge = true
      add('keep who says it', [source])
    }
    const draft = {
      title: '',
      standfirst: '',
      body: [{ type: 'paragraph' as const, text: sentence }],
    }
    if (guessedPronouns(draft as never, pages).length) {
      add('a guessed pronoun: use the name', names.slice(0, 6))
    }
    if (givesDeadRole(sentence, pages)) {
      add('gives a dead person a present part')
    }
    const misdated = meaningFlags(story, sentence, 0).some((flag) =>
      tellsEventAsStart(story, [flag])
    )
    if (misdated) add('tells the date of an event as a premiere')
    if (!reasons.length) return null
    return {
      reasons,
      facts: [...new Set(facts)].slice(0, 20),
      held: held ? [held] : [],
      ...(mayHedge && { mayHedge }),
      ...(mayCorrect && { mayCorrect }),
      ...(theirs && { mayRewrite: true }),
    }
  }
}
