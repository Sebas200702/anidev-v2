/**
 * The hard data of running prose: event words, news of somebody, whatever is
 * said of people, grave words and the name that opens a sentence. The rest is
 * the writer's flags.
 *
 * @module domains/news/utils/source-claims/eventful
 */
import { datedWork } from './dated-work'
import { graveIn } from './grave'
import { type Knowledge, knowledge, namesIn } from './knowledge'
import { readPeople } from './people'
import { isWrongTime } from './relative-time'
import { without } from './strip'
import type { Told } from './supported'
import { EVENT_GROUPS, NEWS_WORD, NOT_NEWS, OF_PLOTS } from './vocabulary'
import { wordsOf } from './words'

/** The sentence without the words that are only a title or a song's slot. */
const bare = (text: string, { titles, songs }: Knowledge) => {
  let left = ` ${wordsOf(without(text, titles)).join(' ')} `
  for (const { slot } of songs) {
    if (slot)
      left = left.replace(new RegExp(` ${slot}(?= (theme|song))`, 'g'), '')
  }
  return left.trim().split(' ')
}

/** A background line backs a word only where it names all the sentence does. */
const inContext = (group: string[], names: string[], { context }: Knowledge) =>
  !group.includes('joins') &&
  names.length > 0 &&
  context.some(
    (line) =>
      group.some((word) => line.said.has(word)) &&
      names.every((name) => line.names.has(name))
  )

const saysTooMuch = (
  text: string,
  known: Knowledge,
  /** What a headline tells needs a claim or a news line, not background. */
  isHeadline = false,
  /** Characters leave, win and fall ill in a premise. */
  isStory = false
) => {
  const words = bare(text, known)
  const names = namesIn(text)
  const isUnbacked = EVENT_GROUPS.some(
    (group) =>
      !(isStory && OF_PLOTS.includes(group[0])) &&
      group.some((word) => words.includes(word)) &&
      !group.some((word) => known.backed.has(word)) &&
      (isHeadline || !inContext(group, names, known))
  )
  const [opener] = /[\p{L}\p{N}]+/u.exec(text) ?? []
  const opensWithName =
    !!opener && namesIn(opener).some((word) => !known.any.has(word))
  const isNews = NEWS_WORD.test(words.join(' ').replace(NOT_NEWS, ''))
  return (
    isUnbacked ||
    opensWithName ||
    (isNews && !isStory && names.some((name) => !known.fresh.has(name)))
  )
}

/** Of people, or grave, with nothing of theirs behind it. */
const againstPeople = (
  sentences: string[],
  story: Told,
  pages: readonly string[],
  isTitle: boolean
) => {
  const grave = new Set(graveIn(sentences, story))
  const people = readPeople(sentences, story, pages, isTitle)
  const isOfWork = datedWork(story, pages)
  return people.map(({ text, isUnsupported, isStory }) => {
    // A work's hiatus is nobody's grave news.
    const isDated = !isTitle && isOfWork(text)
    const isGrave = grave.has(text) && !(isDated && /\bhiatus\b/i.test(text))
    return { isBad: isGrave || (isUnsupported && !isDated), isStory }
  })
}

/** @param sentences - In order, for one may speak of whom the last named */
export const unsupportedProse = (
  sentences: string[],
  story: Told,
  pages: readonly string[] = [],
  isHeadline = false
): string[] => {
  const known = knowledge(story, pages)
  const seen = againstPeople(sentences, story, pages, isHeadline)
  return sentences.filter(
    (text, at) =>
      seen[at].isBad ||
      (!seen[at].isStory && isWrongTime(without(text, known.titles), story)) ||
      saysTooMuch(text, known, isHeadline, seen[at].isStory)
  )
}

/** A heading capitalizes every word: each name in it has to stand somewhere. */
export const unsupportedHeading = (
  headings: string[],
  story: Told,
  pages: readonly string[] = []
): string[] => {
  const known = knowledge(story, pages)
  return headings.filter(
    (text) =>
      againstPeople([text], story, pages, true)[0].isBad ||
      saysTooMuch(text, known) ||
      namesIn(text).some((name) => !known.any.has(name))
  )
}
