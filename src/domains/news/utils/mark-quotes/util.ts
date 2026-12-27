/**
 * Splits a text around the words in doubt, to mark them. Pure.
 *
 * @module domains/news/utils/mark-quotes/util
 */
export interface Segment {
  text: string
  isMarked: boolean
}

export const markQuotes = (text: string, quotes: string[]): Segment[] => {
  const lower = text.toLowerCase()
  const found = quotes
    .filter(Boolean)
    .flatMap((quote) => {
      const start = lower.indexOf(quote.toLowerCase())
      return start === -1 ? [] : [[start, start + quote.length]]
    })
    .sort(([a], [b]) => a - b)
  const segments: Segment[] = []
  let done = 0
  for (const [start, end] of found) {
    if (start < done) continue
    if (start > done) {
      segments.push({ text: text.slice(done, start), isMarked: false })
    }
    segments.push({ text: text.slice(start, end), isMarked: true })
    done = end
  }
  if (done < text.length) {
    segments.push({ text: text.slice(done), isMarked: false })
  }
  return segments
}
