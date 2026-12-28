/**
 * What an article may stand on, by the names the models give the places.
 *
 * @module domains/news/services/composer/places
 */
import type { SourcePage } from '@ai/tools'
import type { Place } from '@news/utils/support'

/** `S1P2` for the pages, `C1` for the catalog lines. */
export const placesOf = (
  pages: readonly SourcePage[],
  catalog: readonly { text: string }[]
): Place[] => [
  ...pages.flatMap(({ number, paragraphs, date }) =>
    paragraphs.map((text, at) => ({ id: `S${number}P${at + 1}`, text, date }))
  ),
  ...catalog.map(({ text }, at) => ({ id: `C${at + 1}`, text })),
]
