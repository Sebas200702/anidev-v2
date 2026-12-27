/**
 * An address a reader could follow: a link, an e-mail or a social handle.
 *
 * @module domains/news/utils/news-doubts/contact
 */
const CONTACTS = [
  /https?:\/\/|\bwww\./i,
  /\b[\w-]+\.(?:com|net|org|jp|io|tv|gg|ly|app|info|xyz|site)\b/i,
  /[\w.+-]+@[\w-]+\.\w+/,
  // Not inside a word: "iDOLM@STER" is a title.
  /(?<![\p{L}\d])@[\p{L}\d_]{2,}/u,
]

export const holdsContact = (texts: string[]): boolean =>
  texts.some((text) => CONTACTS.some((pattern) => pattern.test(text)))
