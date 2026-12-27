/**
 * Reads the facts the scraper writes. Only values of the expected shape come
 * through, so no sentence of a source reaches the writer.
 *
 * @module domains/news/utils/story-input/signal-facts
 */
import { DATE_VALUE } from './dates'
import { plainLine } from './plain'

const TRAILER = /^https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})$/
/** `Role: Name`, both short, the name starting in upper case. */
const CREDIT = /^[\p{Lu}][^:.!?"]{0,39}: \p{Lu}[^:!?"]{0,39}$/u

/** Values with markup are dropped, not repaired: no fact holds any. */
const strings = (value: unknown, limit: number): string[] =>
  Array.isArray(value)
    ? value
        .filter(
          (item): item is string =>
            typeof item === 'string' && !/[<>]/.test(item)
        )
        .map((item) => plainLine(item))
        .filter((item) => item.length > 0)
        .slice(0, limit)
    : []

export const readSignalFacts = (facts: unknown) => {
  const raw = (facts ?? {}) as Record<string, unknown>
  const credits = (value: unknown) =>
    strings(value, 30).filter((item) => CREDIT.test(item))
  return {
    dates: strings(raw.dates, 8).filter((date) => DATE_VALUE.test(date)),
    cast: credits(raw.cast),
    staff: credits(raw.staff),
    titles: strings(raw.titles, 4).filter((title) => title.length <= 120),
    trailerId:
      (typeof raw.trailerUrl === 'string' &&
        TRAILER.exec(raw.trailerUrl)?.[1]) ||
      null,
  }
}
