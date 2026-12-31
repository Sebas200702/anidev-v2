/**
 * A paragraph two pages of a story share goes to a model once.
 *
 * @module domains/news/mappers/source-page/shared
 */
import type { SourcePage } from '@ai/tools'
import { wordsOf } from '@news/utils/source-claims/words'

const keyOf = (text: string) => wordsOf(text).join(' ')

/** Each page keeps its headline, which the main claim is checked against. */
export const withoutRepeats = (pages: SourcePage[]): SourcePage[] => {
  const seen = new Set<string>()
  return pages.map((page) => {
    const paragraphs = page.paragraphs.filter(
      (text, index) => index === 0 || !seen.has(keyOf(text))
    )
    for (const text of paragraphs) seen.add(keyOf(text))
    return { ...page, paragraphs }
  })
}
