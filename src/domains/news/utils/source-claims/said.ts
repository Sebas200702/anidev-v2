/**
 * Whether a sentence says of a person only what the lines of that person say,
 * each clause of whom it names or, without a name, of whom came before.
 *
 * @module domains/news/utils/source-claims/said
 */
import { writtenDate } from '@news/utils/story-input/dates'
import { CLAUSE, clausesOf } from './clauses'
import type { Named } from './names'
import { PEOPLE_WORDS } from './ordinary'
import type { PersonLines } from './person-lines'
import { NOT_A_JOB, withoutJobs } from './roles'
import { without } from './strip'
import { seasonNames, type Told } from './supported'
import { titlesOf } from './titles'
import { wordsOf } from './words'

const PASSIVE =
  /\b(?:was|were|is|are|been|also|newly|officially) (?:announced|revealed|confirmed|named)\b/gi
/** Only of somebody no name came before: the studio, or "it was". */
const ACTIVE =
  /\b(?:announce[sd]?|reveal(?:s|ed)?|confirm(?:s|ed)?)(?: that)?\b/i
const HARMLESS = [
  /\bled by (?=director)/gi,
  /\bin charge of\b/gi,
  new RegExp(
    [
      String.raw`\b(?:the|this|its) new (?=(?:cast|voice|members?|roles?|`,
      String.raw`characters?|season|anime|series|adaptation|staff)\b)`,
    ].join(''),
    'gi'
  ),
  /\ban? new (?=(?:cast )?member\b)/gi,
]
/** `was to direct`: no longer, perhaps. */
const PAST = /\b(?:(?:was|were) to|used to)\b/i
/** It has to give a credit, or say something a line says. */
const CREDIT = new RegExp(
  [
    String.raw`\b(?:cast|staff|members?|roles?|join\w*|appear\w*|featur\w*|`,
    String.raw`includ\w*|add(?:s|ed)?|credit\w*)\b`,
  ].join(''),
  'i'
)

const escaped = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)

const datesOf = ({ claims, catalogDates = [] }: Told) =>
  [
    ...claims.flatMap((claim) => (claim.kind === 'date' ? [claim.date] : [])),
    ...catalogDates,
  ].flatMap(({ value }) => {
    const written = writtenDate(value)
    return [
      written,
      written.replace(/,? \d{4}$/, ''),
      written.replace(/ \d+,/, ''),
      ...(/^\d{4}/.exec(value) ?? []),
    ]
  })

const studiosOf = ({ claims, input }: Told) => [
  ...claims.flatMap((claim) => (claim.kind === 'studio' ? [claim.text] : [])),
  ...(input?.catalog ?? []).flatMap(
    ({ text }) => /^studio of .*: (.*?)\.?$/i.exec(text)?.[1].split(', ') ?? []
  ),
]

export const saidReader = (story: Told, { linesOf }: PersonLines) => {
  const season = seasonNames(story.season)
  const always = [
    ...titlesOf(story),
    ...season,
    ...season.map((s) => `the ${s}`),
  ]
  const dates = datesOf(story)
  const studios = studiosOf(story)
  /** `Series Composition and Screenplay` is one job, not two clauses. */
  const jobsWithAnd = story.claims.flatMap((claim) => {
    const [job] = claim.kind === 'staff' ? claim.text.split(': ') : ['']
    return / and /i.test(job) ? [new RegExp(escaped(job), 'gi')] : []
  })
  /** Does one line set, that of one person, hold all of a clause? */
  const isHeld = (clause: string, lines: string[]) => {
    const left = withoutJobs(clause, lines)
    if (left === null) return false
    const own = new Set(lines.flatMap(wordsOf))
    return wordsOf(left).every(
      (word) => PEOPLE_WORDS.has(word) || own.has(word)
    )
  }
  const bareOf = (sentence: string) => {
    let text = without(sentence, always).replace(NOT_A_JOB, ' ')
    for (const job of jobsWithAnd) {
      text = text.replace(job, (found) => found.replace(/ and /i, ' '))
    }
    text = without(text, dates)
    for (const studio of studios) {
      text = text.replaceAll(
        new RegExp(
          String.raw`\bat (?:the )?(?:studio )?${escaped(studio)}`,
          'gi'
        ),
        ' '
      )
    }
    for (const words of HARMLESS) text = text.replace(words, ' ')
    return text.replace(PASSIVE, ' ').replaceAll('|', ' ')
  }
  return (sentence: string, people: Named[], topic: string[][]): boolean => {
    const names = people.map(({ name }) => name)
    let text = bareOf(sentence)
    const first = Math.min(
      ...names.map((name) => {
        const [before] = without(text, [name]).split(' | ')
        return before.length
      }),
      text.length
    )
    if (names.length) {
      text = `${text.slice(0, first).replace(ACTIVE, ' ')}${text.slice(first)}`
    }
    if (PAST.test(text)) return false
    const own = names.flatMap(linesOf)
    const isCredit =
      CREDIT.test(text) ||
      withoutJobs(text, ['']) === null ||
      wordsOf(without(text, names)).some(
        (word) =>
          !PEOPLE_WORDS.has(word) && own.some((l) => wordsOf(l).includes(word))
      )
    if (names.length && !isCredit) return false
    if (!names.length) {
      const clauses = text.split(CLAUSE)
      return (topic.length ? topic : [[]]).some((lines) =>
        clauses.every((clause) => isHeld(clause, lines))
      )
    }
    return clausesOf(text, names).every(({ clause, who }) =>
      who.every((name) => isHeld(clause, linesOf(name)))
    )
  }
}
