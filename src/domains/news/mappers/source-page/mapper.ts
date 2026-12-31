/**
 * A foreign page into the numbered paragraphs a model may read: only visible
 * text of the article, normalised, without orders and unable to pass for one
 * of our own lines.
 *
 * @module domains/news/mappers/source-page/mapper
 */
import type { SourcePage } from '@ai/tools'
import { cleanText } from '@ai/tools/clean-text'
import { givesOrders, inLatin } from '@news/utils/model-orders'
import { visibleLines } from './lines'

/** About 1,800 tokens for all the pages of a story, their line marks too. */
const MAX_CHARS = 7200
/** `P12 ` and the line break. */
const MARK = 5
const MAX_PARAGRAPH = 700
const MAX_TITLE = 200

const BOILERPLATE =
  /^(?:sources?|via|images?|photos?|credits?|©|read (?:more|also|next)|also read|see also|related|share|tags?|follow us|advertisement|disclosure|fuente|leer mas)\b/i
const VERB =
  /\b(?:announc|reveal|confirm|unveil|launch|premier|debut|releas|perform|join|star|direct|stream|end|delay|anunci|estren|revel|confirm)\w*/i
const NAME = /\p{Lu}[\p{L}'-]+ \p{Lu}[\p{L}'-]+/u
/** `Music: Zuzu` */
const CREDIT = /^\p{Lu}[\p{L} ,&/'()-]{1,60}: \S/u
/** What this announces is what the news is about. */
const OF_STORY = /\b(?:story|synopsis|plot|premise|describes?)\b.*:$/i
/** A paragraph without any of these tells no fact. */
const tellsSomething = (text: string) =>
  // A paragraph that opens as speech is a comment, not the news.
  !text.startsWith('"') &&
  (/[\d"「『《]/.test(text) ||
    NAME.test(text) ||
    VERB.test(text) ||
    CREDIT.test(text))

/** One line, normalised; `|` is the mark between fields of an answer. */
export const plainText = (text: string, max: number): string =>
  cleanText(inLatin(text.normalize('NFKC')), max)
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[‐‑‒–—]/g, '-')
    .replaceAll('|', '/')
    .replace(/\s+/g, ' ')
    .trim()

export interface PageAbout {
  bodyClass: string
  /** The feed's headline: the first paragraph. */
  title: string
  outlet: string
  sourceName: string
  date: string
  /** Pages that share the budget. */
  budget: number
}

export const toSourcePage = (
  html: string,
  { bodyClass, title, outlet, sourceName, date, budget }: PageAbout
): SourcePage & { isSuspicious: boolean } => {
  // Checked before cleaning too, which removes the marks of a forged block.
  const lines = [title, ...visibleLines(html, bodyClass)]
    .map((raw, index) => ({
      text: plainText(raw, index ? MAX_PARAGRAPH : MAX_TITLE),
      isForged: givesOrders(raw.normalize('NFKC')),
    }))
    .filter(({ text }, index) => text && (!index || !BOILERPLATE.test(text)))
  const found = lines.map(({ text }) => text)
  const orders = lines.map(
    ({ text, isForged }) => isForged || givesOrders(text)
  )
  // An order cut in two paragraphs is still one, and both go.
  const halves = found.map(
    (text, index) =>
      !orders[index] &&
      orders[index + 1] === false &&
      givesOrders(`${text} ${found[index + 1]}`)
  )
  let left = MAX_CHARS / budget
  const paragraphs = found.filter((text, index) => {
    const isOrder = orders[index] || halves[index] || halves[index - 1]
    // The headline and the lead hold the news, whatever their words.
    const isTold = tellsSomething(text) || OF_STORY.test(found[index - 1] ?? '')
    if (isOrder || (index > 1 && !isTold)) return false
    left -= text.length + MARK
    return left >= 0
  })
  return {
    number: 1,
    outlet: outlet.replace(/\.\w+$/, ''),
    sourceName,
    date,
    paragraphs,
    isSuspicious: orders.includes(true) || halves.includes(true),
  }
}
