/**
 * Whether a sentence the readers found can still be understood once what stood
 * before it is gone. Pure.
 *
 * @module domains/news/services/composer/leans
 */
import type { LeansOn } from '@news/utils/prune-draft/body'
import { losesItsName } from '@news/utils/prune-draft/introduced'
import {
  knownPeople,
  namesOfStory,
  standsAlone,
} from '@news/utils/source-claims/names'
import type { StoryInput } from '@news/utils/story-input'
import { isOrphan } from './orphans'
import { LEANS } from './unfit'

/** `Meanwhile, they`, `When she returns`: of somebody named before. */
const PERSON = /\b(?:he|she|him|they|them)\b/i
const FULL = /(\p{Lu}[\p{L}\p{M}'’-]+)(?: \p{Lu}[\p{L}\p{M}'’-]+)+/gu

export const leansOnCut = (story: StoryInput): LeansOn => {
  const known = namesOfStory(story)
  const people = new Set(knownPeople(story))
  /** A character goes by the first name; of a real person it says too little. */
  const charactersIn = (texts: readonly string[]) =>
    texts.flatMap((text) =>
      [...text.matchAll(FULL)].flatMap(([full, first]) =>
        people.has(full) ? [] : [first]
      )
    )
  return (text, { hasFallen, fallen, kept }) => {
    if (isOrphan(text, hasFallen, fallen, kept)) return true
    if (losesItsName(text, fallen, kept, [...known, ...charactersIn(fallen)])) {
      return true
    }
    if (!hasFallen) return false
    const at = text.search(PERSON)
    return (
      LEANS.test(text) || (at >= 0 && !standsAlone(text.slice(0, at), known))
    )
  }
}
