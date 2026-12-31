/**
 * Slips that a reader let through in real drafts and code can prove from the
 * pages: a wrong year, a cast counted or called new that no page counts or
 * calls so, a delay retold, one date for two seasons, a team for a season whose
 * page says it is not announced. Pure.
 *
 * @module domains/news/utils/fact-slips/util
 */
const MONTH =
  '(?:January|February|March|April|May|June|July|August|September|October|November|December)'
const DAY = new RegExp(String.raw`\b(${MONTH} \d{1,2}),? (\d{4})\b`, 'g')
const DAY_FIRST = new RegExp(String.raw`\b(\d{1,2}) (${MONTH}) (\d{4})\b`, 'g')

/** @param pages - Paragraphs, their bare days with a year */
export const rightYears = (text: string, pages: readonly string[]): string => {
  const given = pages.flatMap((page) => [...page.matchAll(DAY)])
  /** The one year the pages give this day, else the one said. */
  const yearOf = (day: string, said: string) => {
    const years = new Set(given.filter((m) => m[1] === day).map((m) => m[2]))
    const [only] = years
    return years.size === 1 ? only : said
  }
  return text
    .replace(DAY, (said, day: string, year: string) => {
      const right = yearOf(day, year)
      return right === year ? said : `${day}, ${right}`
    })
    .replace(DAY_FIRST, (_, day: string, month: string, year: string) => {
      const right = yearOf(`${month} ${day}`, year)
      return `${day} ${month} ${right}`
    })
}

const NUMBERS = 'two three four five six seven eight nine ten eleven twelve'
const COUNT = new RegExp(
  String.raw`\b(${NUMBERS.replaceAll(' ', '|')}|\d+) (?:new|more|additional) (?:voice |cast )?(?:actors|members|voices)\b`,
  'i'
)
const NEW_CAST = /\bnew (?:cast|voice)\b/i
const SAYS_NEW = new RegExp(
  [
    String.raw`\b(?:new(?:ly)?|more|additional|join\w*|add\w*)\b[^.]*\b(?:cast|`,
    String.raw`voices?|members?)\b|\b(?:cast|members?)\b[^.]*\b(?:join\w*|`,
    String.raw`add\w*|new)\b`,
  ].join(''),
  'i'
)
const DELAY = /\b(?:postponed|delayed|pushed back) by \w+ (?:week|month|year)/i
const SEASONS =
  /\b(?:first (?:two|three)|both) seasons\b[^.]*\b(?:aired|premiered|debuted)\b/i
const DATE = new RegExp(
  String.raw`\b(?:${MONTH} (?:\d{1,2}, )?)?(?:19|20)\d\d\b`,
  'g'
)
const UNTOLD = /\b(?:staff|studio)\b[^.]*\bnot (?:yet )?(?:been )?announced\b/i
const TEAM = new RegExp(
  [
    String.raw`\b(?:is|are|will)\b[^.]*\b(?:animation|animating|animate|`,
    String.raw`direct\w*|compos\w*)\b|\bstaff of the (?:final|new|next|`,
    String.raw`third) season\b[^.]*\binclud`,
  ].join(''),
  'i'
)
const DENIES = /\b(?:not|no)\b/i
/** A change a page tells as made is no news of what comes next. */
const MADE = /\btook over\b/i
const MAKING =
  /\b(?:takes? over|taking over|replaces|succeeds|steps? in|staff changes)\b/i
/** Voices a page only names as guests of an event. */
const GUESTS = /\bmembers will appear\b|\bevent\b[^.]*\bcast\b/i
const RETURNS = new RegExp(
  [
    String.raw`\b(?:return\w*|repris\w*)\b[^.]*\b(?:cast|voices?|roles?)\b|`,
    String.raw`\b(?:cast|voices?)\b[^.]*\b(?:return\w*|repris\w*)\b`,
  ].join(''),
  'i'
)
const STAYS =
  /\b(?:return\w*|repris\w*)\b|\b(?:sequel|season \d|(?:second|third) season) (?:features|stars)\b/i
/** Copies are of books. */
const COPIES = /\banime\b[^.]*\bcopies\b/i
const BOOKS = /\b(?:manga|novels?|books?)\b/i
type Rule = [reason: string, isSlip: (said: string, text: string) => boolean]

const isUncounted = (sentence: string, text: string) => {
  const count = COUNT.exec(sentence)?.[1]
  if (!count) return false
  const counted = new RegExp(
    String.raw`\b${count} (?:\w+ )?(?:\w+ )?(?:actors|members|voices)\b`,
    'i'
  )
  return !counted.test(text)
}

const isDelayUnsaid = (sentence: string, text: string) => {
  const delay = DELAY.exec(sentence)?.[0]
  return !!delay && !text.toLowerCase().includes(delay.toLowerCase())
}

const RULES: Rule[] = [
  ['a count of people no page gives', isUncounted],
  [
    'no page announces new cast',
    (said, text) => NEW_CAST.test(said) && !SAYS_NEW.test(text),
  ],
  ['no page gives the length of the delay', isDelayUnsaid],
  [
    'one date for more than one season',
    (said) => SEASONS.test(said) && [...said.matchAll(DATE)].length === 1,
  ],
  [
    'the page says the team is not announced yet',
    (said, text) => UNTOLD.test(text) && TEAM.test(said) && !DENIES.test(said),
  ],
  [
    'the page tells of a change already made, not of a new one',
    (said, text) => MADE.test(text) && MAKING.test(said),
  ],
  [
    'no page says these voices are cast again',
    (said, text) =>
      GUESTS.test(text) && !RETURNS.test(text) && STAYS.test(said),
  ],
  [
    'copies are of the books, not of the anime',
    (said) => COPIES.test(said) && !BOOKS.test(said),
  ],
]

/** @returns Why the pages do not bear the sentence, or `null` */
export const slipIn = (
  sentence: string,
  pages: readonly string[]
): string | null => {
  const text = pages.join('\n')
  return RULES.find(([, isSlip]) => isSlip(sentence, text))?.[0] ?? null
}
