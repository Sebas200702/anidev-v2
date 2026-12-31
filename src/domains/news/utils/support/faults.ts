/**
 * What code can tell against a sentence from the places it was written from.
 * It never says a sentence is true: a second reader does, and a fault here is
 * one its word does not clear.
 *
 * @module domains/news/utils/support/faults
 */
import { graveIn } from '@news/utils/source-claims/grave'
import { namesIn } from '@news/utils/source-claims/knowledge'
import { peopleReader } from '@news/utils/source-claims/names'
import { isWrongTime } from '@news/utils/source-claims/relative-time'
import {
  FIRST_PERSON,
  GRAVE_ACT,
  PERSON_PRONOUN,
  plain,
} from '@news/utils/source-claims/stands-words'
import { without } from '@news/utils/source-claims/strip'
import { titlesOf } from '@news/utils/source-claims/titles'
import { wordsOf } from '@news/utils/source-claims/words'
import type { StoryInput } from '@news/utils/story-input'
import { isAbsent } from './absent'
import { clauseJudge } from './given'
import { clausesOf, jobsIn } from './clauses'
import { runsOf } from './counted'
import { linesOf } from './lines'
import { POINTED } from './frame'
import { pagePlotReader } from './page-plot'
import { plotReader } from './plot'
import type { Clause, Fault, Place } from './types'

const DEATH = /\b(?:die[ds]?|dead|death)\b/gi
const DIED = plain('died')
/** `Cursed with youth, they...`: a participle that opens is nobody's name. */
const OPENING = /^\W*(\p{Lu}\p{Ll}+(?:ed|ing)) \p{Ll}/u
/** He of a sentence is whoever the one before told of. */
const LEANS = /^\W*(?:he|she|his|her|they|their)\b/i

export const faultFinder = (places: readonly Place[], story: StoryInput) => {
  // A name of the news that is a person's is no title to leave out.
  const titles = [
    ...new Set([story.work, ...titlesOf(story)].filter((t) => t !== null)),
  ].filter((title) => title === story.work || title !== story.subject)
  const texts = places.map(({ text }) => text)
  const tellsPlot = plotReader(story)
  const lines = linesOf(places, titles)
  const held = new Set([
    ...lines.flatMap(({ words }) => [...words]),
    ...runsOf(texts).map(String),
  ])
  const lower = new Set(
    texts.flatMap((text) => text.match(/(?<![\p{L}\p{M}])\p{Ll}+/gu) ?? [])
  )

  const { ofPerson, ofDate, ofEvent } = clauseJudge(lines, held)

  const clauseFault = (
    clauses: Clause[],
    said: string,
    people: ReadonlySet<string>,
    isPointed: boolean
  ): Fault | null => {
    for (const clause of clauses) {
      const isPersonal =
        clause.names.some((name) => people.has(name)) ||
        (isPointed && !clause.names.length && clause.content.length > 0)
      // Who "he" or "the director" is cannot be told here: no job is theirs.
      const isUnknown = isPersonal && !clause.names.length
      if (isUnknown && jobsIn(clause.text.replace(POINTED, ' ')).length) {
        return 'person'
      }
      const fault =
        (isPersonal && ofPerson(clause, said)) ||
        (!isPersonal && clause.dates.length > 0 && ofDate(clause, said)) ||
        (!isPersonal && !clause.dates.length && ofEvent(clause, said))
      if (fault) return fault
    }
    return null
  }

  /** @param isTitle - A headline capitalizes words that name nobody */
  return (sentence: string, isTitle = false): Fault | null => {
    const said = without(sentence, titles).replaceAll('|', ' ')
    const peopleIn = peopleReader(story, texts, isTitle)
    const named = peopleIn(sentence)
    const people = new Set(
      named.flatMap(({ name }) => wordsOf(name).map(plain))
    )
    const isPointed = POINTED.test(said) || PERSON_PRONOUN.test(said)
    // Told of characters, by the premise: whoever leaves there is nobody.
    const isPlot = !people.size && tellsPlot(said)
    const [, opener = ''] = OPENING.exec(said) ?? []
    const names = namesIn(said.replace(opener, opener.toLowerCase())).map(plain)
    const isPlain = (word: string) => isTitle && lower.has(word)
    const strangeIn = () =>
      isAbsent(said.replace(/\p{Ll}+/gu, ' '), names, held) ? 'absent' : null
    if (isPlot) return strangeIn()
    // A work's hiatus is nobody's grave news.
    const bare =
      people.size || isPointed ? sentence : sentence.replace(/hiatus/gi, '')
    // The death that is the news, as a page tells it of that very person.
    const isNews =
      story.events.includes('death') &&
      names.length > 0 &&
      lines.some(
        ({ words }) => words.has(DIED) && names.every((name) => words.has(name))
      )
    const act = isNews ? said.replace(DEATH, ' ') : said
    if (GRAVE_ACT.test(act) || graveIn([bare], story).length) {
      // The page tells it of characters its plot alone names.
      const { isStranger, isPagePlot } = pagePlotReader(
        story,
        texts,
        peopleIn
      )(said, named)
      const isTold = isPagePlot && !isStranger && !LEANS.test(sentence)
      return isTold ? strangeIn() : 'grave'
    }
    if (isWrongTime(sentence, story) || FIRST_PERSON.test(said)) return 'time'
    if (
      isAbsent(
        said,
        names.filter((word) => !isPlain(word)),
        held
      )
    )
      return 'absent'
    const clauses = clausesOf(said, 0, isPlain)
    return clauseFault(clauses, said, people, isPointed)
  }
}
