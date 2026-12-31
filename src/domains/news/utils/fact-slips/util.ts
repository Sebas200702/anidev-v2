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
const DAY = RegExp(`\\b(${MONTH} \\d{1,2}),? (\\d{4})\\b`, 'g')
const DAY_FIRST = RegExp(`\\b(\\d{1,2}) (${MONTH}) (\\d{4})\\b`, 'g')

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
    .replace(
      DAY_FIRST,
      (_, day: string, month: string, year: string) =>
        `${day} ${month} ${yearOf(`${month} ${day}`, year)}`
    )
}

const NUMBERS = 'two three four five six seven eight nine ten eleven twelve'
const COUNT = RegExp(
  `\\b(${NUMBERS.replaceAll(' ', '|')}|\\d+) (?:new|more|additional) (?:voice |cast )?(?:actors|members|voices)\\b`,
  'i'
)
const NEW_CAST = /\bnew (?:cast|voice)\b/i
const SAYS_NEW =
  /\b(?:new(?:ly)?|more|additional|join\w*|add\w*)\b[^.]*\b(?:cast|voices?|members?)\b|\b(?:cast|members?)\b[^.]*\b(?:join\w*|add\w*|new)\b/i
const DELAY = /\b(?:postponed|delayed|pushed back) by \w+ (?:week|month|year)/i
const SEASONS =
  /\b(?:first (?:two|three)|both) seasons\b[^.]*\b(?:aired|premiered|debuted)\b/i
const DATE = RegExp(`\\b(?:${MONTH} (?:\\d{1,2}, )?)?(?:19|20)\\d\\d\\b`, 'g')
const UNTOLD = /\b(?:staff|studio)\b[^.]*\bnot (?:yet )?(?:been )?announced\b/i
const TEAM =
  /\b(?:is|are|will)\b[^.]*\b(?:animation|animating|animate|direct\w*|compos\w*)\b|\bstaff of the (?:final|new|next|third) season\b[^.]*\binclud/i
const DENIES = /\b(?:not|no)\b/i
/** A change a page tells as made is no news of what comes next. */
const MADE = /\btook over\b/i
const MAKING =
  /\b(?:takes? over|taking over|replaces|succeeds|steps? in|staff changes)\b/i
/** Voices a page only names as guests of an event. */
const GUESTS = /\bmembers will appear\b|\bevent\b[^.]*\bcast\b/i
const RETURNS =
  /\b(?:return\w*|repris\w*)\b[^.]*\b(?:cast|voices?|roles?)\b|\b(?:cast|voices?)\b[^.]*\b(?:return\w*|repris\w*)\b/i
const STAYS =
  /\b(?:return\w*|repris\w*)\b|\b(?:sequel|season \d|(?:second|third) season) (?:features|stars)\b/i
/** Copies are of books. */
const COPIES = /\banime\b[^.]*\bcopies\b/i
const BOOKS = /\b(?:manga|novels?|books?)\b/i
/** @returns Why the pages do not bear the sentence, or `null` */
export const slipIn = (
  sentence: string,
  pages: readonly string[]
): string | null => {
  const text = pages.join('\n')
  const count = COUNT.exec(sentence)?.[1]
  if (count) {
    const counted = RegExp(
      `\\b${count} (?:\\w+ )?(?:\\w+ )?(?:actors|members|voices)\\b`,
      'i'
    )
    if (!counted.test(text)) return 'a count of people no page gives'
  }
  if (NEW_CAST.test(sentence) && !SAYS_NEW.test(text)) {
    return 'no page announces new cast'
  }
  const delay = DELAY.exec(sentence)?.[0]
  if (delay && !text.toLowerCase().includes(delay.toLowerCase())) {
    return 'no page gives the length of the delay'
  }
  if (SEASONS.test(sentence) && sentence.match(DATE)?.length === 1) {
    return 'one date for more than one season'
  }
  if (UNTOLD.test(text) && TEAM.test(sentence) && !DENIES.test(sentence)) {
    return 'the page says the team is not announced yet'
  }
  if (MADE.test(text) && MAKING.test(sentence)) {
    return 'the page tells of a change already made, not of a new one'
  }
  if (GUESTS.test(text) && !RETURNS.test(text) && STAYS.test(sentence)) {
    return 'no page says these voices are cast again'
  }
  if (COPIES.test(sentence) && !BOOKS.test(sentence)) {
    return 'copies are of the books, not of the anime'
  }
  return null
}
