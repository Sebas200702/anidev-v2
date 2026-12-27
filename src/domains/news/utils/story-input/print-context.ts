/**
 * What our catalog holds of a manga or a novel, as lines of context.
 *
 * @module domains/news/utils/story-input/print-context
 */
import type { CatalogPrint } from './types'

const animeText = ({ title, year }: CatalogPrint['anime'][number]) =>
  year ? `${title} (${year})` : title

export const printLines = (
  name: string,
  { authors, magazine, volumes, anime }: CatalogPrint,
  /** The news gives its last volume: ours may be one behind. */
  isEnding: boolean
): string[] => [
  ...(authors.length ? [`Author of ${name}: ${authors.join(', ')}.`] : []),
  ...(magazine ? [`Magazine of ${name}: ${magazine}.`] : []),
  ...(volumes && !isEnding ? [`Volumes of ${name}: ${volumes}.`] : []),
  ...(anime.length
    ? [`Anime adaptation of ${name}: ${animeText(anime[0])}.`]
    : []),
]
