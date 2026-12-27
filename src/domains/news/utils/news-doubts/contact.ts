/**
 * An address a reader could follow: a link, an e-mail or a social handle.
 *
 * @module domains/news/utils/news-doubts/contact
 */
const CONTACTS = [
  /https?:\/\/|\bwww\./i,
  // Any "name.suffix" but a title like Dr.Stone.
  /(?<![\p{L}\d.])(?!(?:dr|mr|mrs|ms|st|vs|vol|no|jr|sr)\.)[\p{L}\d][\p{L}\d-]+\.\p{L}{2,}/iu,
  /[\w.+-]+@[\w-]+\.\w+/,
  // Not inside a word: "iDOLM@STER" is a title.
  /(?<![\p{L}\d])@[\p{L}\d_]{2,}/u,
]

export const holdsContact = (texts: string[]): boolean =>
  texts.some((text) => CONTACTS.some((pattern) => pattern.test(text)))
