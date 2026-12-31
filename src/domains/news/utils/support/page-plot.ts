/**
 * The plot as the pages tell it, and who is a character there and nowhere
 * else. By place: a paragraph that opens a synopsis, up to the first sentence
 * that dates something, works on the series or points at somebody by a trade.
 * Pure.
 *
 * @module domains/news/utils/support/page-plot
 */
import { datesIn } from '@news/utils/added-dates'
import { piecesOf } from '@news/utils/prune-draft/pieces'
import { isGraveText } from '@news/utils/source-claims/grave'
import type { Named, peopleReader } from '@news/utils/source-claims/names'
import { isAtWork, JOB } from '@news/utils/source-claims/pointers'
import { without } from '@news/utils/source-claims/strip'
import type { Told } from '@news/utils/source-claims/supported'
import { premiseOf, titlesOf } from '@news/utils/source-claims/titles'
import { COMMON } from '@news/utils/source-claims/vocabulary'
import { holds, wordsOf } from '@news/utils/source-claims/words'
import { FRAME, POINTED } from './frame'

/** `Frieren follows an elf`, once its title is a sign. */
const TITLED =
  /^\W*\|\W*(?:follows|tells the (?:story|tale)|centers on|centres on|revolves around|is (?:about|set in))\b/i
/** A line that hands over to the synopsis. */
const INTRODUCES =
  /\b(?:describes?|described|summarizes?|synopsis|plot|story|premise)\b[^.]*:\s*$/i

/** The trades of a text that the plot told so far does not have. */
const strangeJobs = (text: string, plot: string): string[] =>
  Array.from(text.matchAll(JOB), ([job]) => job).filter(
    (job) => !plot.toLowerCase().includes(job.toLowerCase())
  )

/** Dated, at work on the series or somebody by a trade: no fiction. */
const isReal = (told: string, premise: string) =>
  isAtWork(told) ||
  POINTED.test(told) ||
  strangeJobs(told, premise).length > 0 ||
  datesIn(told).length > 0

interface PagePlot {
  /** Characters, terms and places of the plot alone. */
  names: string[]
  /** How many of its words a sentence shares. */
  shared: (text: string) => number
}

/** `follows the young knight Gardo`, never `follows a knight whom Abe drew`. */
const BEFORE_HERO = /^\W*(?:(?!who|which|that|by )\p{Ll}[\p{L}-]* ){0,4}/u
const isHero = (opening: string, name: string) =>
  wordsOf(opening.replace(BEFORE_HERO, '')).join(' ').startsWith(name)

const escaped = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)

const pagePlotOf = (
  story: Told,
  given: readonly string[],
  peopleIn: ReturnType<typeof peopleReader>
): PagePlot => {
  const titles = titlesOf(story)
  const premise = premiseOf(story)
  const plot: { text: string; opening: string }[] = []
  const rest: string[] = []
  for (const [at, paragraph] of given.entries()) {
    let isOn = at > 0 && INTRODUCES.test(given[at - 1])
    for (const piece of piecesOf([paragraph])) {
      const said = without(piece, titles)
      const isFrame = FRAME.test(said) || TITLED.test(said)
      const told = said.replace(FRAME, ' ').replace(TITLED, ' ')
      isOn = (isOn || isFrame) && !isReal(told, premise)
      if (isOn) plot.push({ text: piece, opening: isFrame ? told : '' })
      else rest.push(piece)
    }
  }
  /**
   * The hero of the opening, a title with its article, or somebody of a calm
   * sentence; never a credit.
   */
  const isCharacter = (name: string) => {
    const said = escaped(name)
    const outside = rest.map((text) =>
      text.replace(new RegExp(String.raw`\bas (?:the )?${said}`, 'gi'), ' ')
    )
    if (outside.some((text) => holds(text, name))) return false
    const told = plot.filter(({ text }) => holds(text, name))
    if (
      told.some(({ text }) =>
        new RegExp(String.raw`\bby ${said}`, 'i').test(text)
      )
    ) {
      return false
    }
    return told.some(
      ({ text, opening }) =>
        isHero(opening, name) ||
        !isGraveText(text) ||
        new RegExp(String.raw`\b(?:the|an?) (?:\w+ )?${said}`, 'i').test(text)
    )
  }
  const names = plot
    .flatMap(({ text }) => peopleIn(text))
    .map(({ name }) => name)
  const words = new Set(
    plot
      .flatMap(({ text }) => wordsOf(text))
      .filter((word) => word.length > 3 && !COMMON.has(word))
  )
  return {
    names: [...new Set(names)].filter(isCharacter),
    shared: (text) =>
      new Set(wordsOf(text).filter((word) => words.has(word))).size,
  }
}

/** Of our sentences that share this many words, the page tells the plot. */
const MIN_SHARED = 3

/** @returns Reads whom a sentence of ours, its titles aside, tells of */
export const pagePlotReader = (
  story: Told,
  given: readonly string[],
  peopleIn: ReturnType<typeof peopleReader>
) => {
  const page = pagePlotOf(story, given, peopleIn)
  const isCharacter = ({ name }: Named) =>
    page.names.some((known) => holds(known, name))
  return (said: string, people: readonly Named[]) => {
    const isFiction = !isReal(said.replace(FRAME, ' '), premiseOf(story))
    const sure = people.filter(({ isSure }) => isSure)
    const isTold = people.some(isCharacter) || page.shared(said) >= MIN_SHARED
    return {
      isStranger: sure.some((one) => !(isFiction && isCharacter(one))),
      isPagePlot: isFiction && isTold,
    }
  }
}
