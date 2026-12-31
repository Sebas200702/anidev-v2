/**
 * The places an author cites, left in its text, out of it: a reader has no use
 * for "(S1P2)". Pure.
 *
 * @module domains/news/mappers/news-draft/place-marks
 */
import type { NewsArticle as WriterArticle } from '@ai/agents'

const PLACE = String.raw`(?:S\d+P\d+|C\d+)`
const MARK = new RegExp(
  String.raw`\s*[([]\s*(${PLACE}(?:\s*[,;]\s*${PLACE})*)\s*[)\]]`,
  'g'
)

/** `(C99)` may name a product: a catalog line goes only if it is one. */
export const withoutPlaceMarks = (
  { headline, standfirst, body }: WriterArticle,
  places: ReadonlySet<string>
): WriterArticle => {
  const bare = (text: string) =>
    text
      .replace(MARK, (mark, inner: string) =>
        inner
          .split(/\s*[,;]\s*/)
          .every((place) => place.startsWith('S') || places.has(place))
          ? ''
          : mark
      )
      .trim()
  return {
    headline: bare(headline),
    standfirst: bare(standfirst),
    body: body.map((part) => ({
      ...part,
      subheading: part.subheading ? bare(part.subheading) : part.subheading,
      text: bare(part.text),
    })),
  }
}
