/**
 * Sentences about people, which say nothing but what is known of them. Denied
 * by default: what no line of that very person holds is not true for us.
 *
 * @module domains/news/utils/source-claims/people
 */
import { type Named, peopleReader } from './names'
import { personLines } from './person-lines'
import { isAtWork, type PointedBy, pointerReader, type Topic } from './pointers'
import { saidReader } from './said'
import { without } from './strip'
import type { Told } from './supported'
import { titlesOf } from './titles'
import { NEWS_WORD, NOT_NEWS } from './vocabulary'
import { wordsOf } from './words'

/** Not, no more, or no longer: said of a person it needs a line saying so. */
const NEGATION = new RegExp(
  [
    String.raw`\b(?:not(?! only)|never|cannot|nor|neither|none|nobody|nothing|`,
    'without|no|former(?:ly)?|ex|unable|refus(?:es?|ed|ing|al)|',
    String.raw`declin(?:es?|ed|ing))\b|n['’]t\b`,
  ].join(''),
  'giu'
)
/** `Sousou no Frieren`, `No. 6`. */
const NO_NEGATION = /\p{Lu}[\p{L}\p{M}]* no \p{Lu}|\b[Nn]o\.? ?\d/gu

/** These point at one person, whoever it is. */
const SURE = new Set<PointedBy>(['job', 'pronoun'])

export interface PersonSentence {
  text: string
  /** It says more of a person than any line about that person. */
  isUnsupported: boolean
  /** It denies something of a person, and nothing says so. */
  isDenied: boolean
  /** The people it names. */
  names: string[]
  /** Of the plot of our own premise. */
  isStory: boolean
}

/**
 * @param sentences - In order: a pronoun speaks of whom the last one named
 * @param given - Everything else the writer read, which backs nothing here
 */
export const readPeople = (
  sentences: readonly string[],
  story: Told,
  given: readonly string[] = [],
  isTitle = false
): PersonSentence[] => {
  const { facts = [], catalog = [] } = story.input ?? {}
  const texts = [...facts, ...catalog].map(({ text }) => text)
  const peopleIn = peopleReader(story, [...given, ...texts], isTitle)
  const pointsAt = pointerReader(story)
  const lines = personLines(story)
  const isSaid = saidReader(story, lines)
  const titles = titlesOf(story)
  let topic: Topic = 'none'
  let last: string[] = []

  const isDenied = (text: string, own: string[]) => {
    const said = without(text, titles).replace(NO_NEGATION, ' ')
    const words = new Set(own.flatMap(wordsOf))
    return Array.from(said.matchAll(NEGATION), ([no]) => no).some(
      (word) => !wordsOf(word).every((part) => words.has(part))
    )
  }
  /** Beside a new season or film, only a claim names somebody. */
  const isBesideNew = (text: string, names: string[]) =>
    text.toLowerCase().search(NOT_NEWS) >= 0 &&
    names.some((name) => !lines.isClaimed(name))

  /** Told as joining or announced now, but nothing new says so. */
  const isOld = (text: string, names: string[]) =>
    NEWS_WORD.test(wordsOf(text).join(' ').replace(NOT_NEWS, '')) &&
    !names.every(lines.isNew)

  const ofNamed = (text: string, named: Named[]): PersonSentence => {
    const names = named.map(({ name }) => name)
    return {
      text,
      names,
      isStory: false,
      isUnsupported:
        isBesideNew(text, names) ||
        isOld(without(text, titles), names) ||
        !isSaid(text, named, []),
      isDenied:
        named.some(({ isSure }) => isSure) &&
        isDenied(text, names.flatMap(lines.linesOf)),
    }
  }
  /** Whoever the last sentence named is whom a noun or a pronoun means. */
  const ofPointed = (text: string, by: PointedBy, names: string[]) => {
    const own = names.map(lines.linesOf)
    return {
      isUnsupported:
        isOld(without(text, titles), names) || !isSaid(text, [], own),
      isDenied: SURE.has(by) && isDenied(text, own.flat()),
    }
  }

  return sentences.map((text) => {
    const named = peopleIn(text)
    if (named.length > 0) {
      topic = 'person'
      last = named.map(({ name }) => name)
      return ofNamed(text, named)
    }
    const { pointed, isStory } = pointsAt(text, topic)
    if (isStory) topic = 'story'
    else if (topic === 'story' && isAtWork(text)) topic = 'none'
    const before = topic === 'person' ? last : []
    const read = pointed
      ? ofPointed(text, pointed, before)
      : { isUnsupported: false, isDenied: false }
    return { text, names: [], isStory, ...read }
  })
}
