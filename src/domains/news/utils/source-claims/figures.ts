/**
 * One figure, two pages, two numbers: nothing tells which one holds.
 *
 * @module domains/news/utils/source-claims/figures
 */
import type { SourcePage } from '@ai/tools'

const COPIES = /(\d+(?:[.,]\d+)*) (million )?copies\b/gi

const amounts = ({ paragraphs }: SourcePage) =>
  [...paragraphs.join('\n').matchAll(COPIES)].map(([, value, million]) => ({
    said: million ? `${value} million` : value,
    of: Number(value.replaceAll(',', '')) * (million ? 1_000_000 : 1),
  }))

/** Pages that share one number agree, whatever else one of them counts. */
export const figureClashes = (pages: readonly SourcePage[]): string[] => {
  const [first, ...rest] = pages.map(amounts).filter((found) => found.length)
  if (!first) return []
  const other = rest.find((found) =>
    found.every((theirs) => first.every((mine) => mine.of !== theirs.of))
  )
  return other
    ? [`Two numbers of copies were read: ${first[0].said} and ${other[0].said}`]
    : []
}
