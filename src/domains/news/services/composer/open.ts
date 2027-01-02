/**
 * The sentences of a draft no page says by itself, each with what code can
 * tell against it. Nothing is exempt: a calm line about the plot is asked
 * about like any other.
 *
 * @module domains/news/services/composer/open
 */
import type { NewsDraft } from '@news/types'
import { givesDeadRole } from '@news/utils/deceased'
import { givesOtherDate } from '@news/utils/other-season'
import { piecesOf } from '@news/utils/prune-draft/pieces'
import { isWrongTime } from '@news/utils/source-claims/relative-time'
import { standsOn } from '@news/utils/source-claims/stands'
import { wordsOf } from '@news/utils/source-claims/words'
import type { StoryInput } from '@news/utils/story-input'
import {
  type Fault,
  type Place,
  supportOf,
  withYears,
} from '@news/utils/support'
import { textsOf } from './texts'

export interface Open {
  /** The sentence, and why no reader's word is enough for it. */
  sentences: Map<string, Fault | null>
  /** Whether the places a reader names say anything of the sentence. */
  isHeldBy: (sentence: string, places: readonly string[]) => boolean
  /** Whether a number or date a reader misses stands in those places. */
  hasNumber?: (missing: string, places: readonly string[]) => boolean
}

const MONTH =
  /^(?:january|february|march|april|may|june|july|august|september|october|november|december)$/

/** Whether every word missed is a number or a month those places give. */
const numberIn =
  (places: readonly Place[]) => (missing: string, ids: readonly string[]) => {
    const lost = wordsOf(missing)
    const isNumber = lost.every((w) => /^\d+$/.test(w) || MONTH.test(w))
    const given = new Set(
      places
        .filter(({ id }) => ids.includes(id))
        .flatMap(({ text }) => wordsOf(text))
    )
    return lost.length > 0 && isNumber && lost.every((w) => given.has(w))
  }

/** What is grave or denied has to be seen, wherever it stands. */
const addFlagged = (
  sentences: Open['sentences'],
  flagged: readonly string[]
) => {
  for (const sentence of flagged) {
    if (!sentences.has(sentence)) sentences.set(sentence, 'grave')
  }
}

/** @param flagged - Sentences the rules about people and events doubt */
export const openIn = (
  draft: NewsDraft,
  story: StoryInput,
  places: readonly Place[],
  flagged: readonly string[]
): Open => {
  // The catalog is background: no headline rests on it.
  const pages = places.filter(({ id }) => id.startsWith('S'))
  const [head, body] = [supportOf(pages, story), supportOf(places, story)]
  const titles = [story.work, story.nativeTitle, ...(story.aliases ?? [])]
  const own = titles.filter((title): title is string => !!title)
  const headline = new Set(piecesOf([draft.title]))
  const headings = new Set(
    draft.body.flatMap((block) =>
      block.type === 'heading' ? [block.text] : []
    )
  )
  const sentences = new Map<string, Fault | null>()
  for (const sentence of piecesOf(textsOf(draft))) {
    const isTitle = headline.has(sentence)
    const isHeading = headings.has(sentence)
    // A heading that names nothing tells nothing.
    if (isHeading && !flagged.includes(sentence)) continue
    const given = isTitle ? pages : places
    const texts = given.map(({ text }) => text)
    // A bare day has the year of its page.
    const dated = given.map(({ text, date }) => withYears(text, date))
    if (!isWrongTime(sentence, story) && standsOn(sentence, texts, own)) {
      continue
    }
    const isDated =
      (givesOtherDate(sentence, texts) && givesOtherDate(sentence, dated)) ||
      givesDeadRole(sentence, texts)
    const { faultOf } = isTitle ? head : body
    sentences.set(
      sentence,
      isDated ? 'time' : faultOf(sentence, isTitle || isHeading)
    )
  }
  addFlagged(sentences, flagged)
  return {
    sentences,
    isHeldBy: (sentence, ids) =>
      (headline.has(sentence) ? head : body).isHeldBy(sentence, ids),
    hasNumber: numberIn(places),
  }
}

/** What code can prove: no reader overrides it. The rest is for the readers. */
const VETO = new Set<Fault | null>([
  'absent',
  'denied',
  'hedge',
  'time',
  'grave',
])

/** @returns The same, with only the faults that hold whatever readers say */
export const vetoed = (open: Open): Open => ({
  ...open,
  sentences: new Map(
    [...open.sentences].map(([text, fault]) => [
      text,
      VETO.has(fault) ? fault : null,
    ])
  ),
})
