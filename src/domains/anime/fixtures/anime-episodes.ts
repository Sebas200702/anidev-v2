/**
 * Episode-catalog fixture for the detail-page showcase and tests.
 *
 * @module domains/anime/fixtures/anime-episodes
 */
import type { AnimeEpisodesSection } from '@anime/utils/load-anime-detail-sections'

/** Three Cowboy Bebop episodes out of the 26-episode catalog. */
export const animeEpisodesFixture: AnimeEpisodesSection = {
  total: 26,
  list: [
    ['Asteroid Blues', '1998-10-23'],
    ['Stray Dog Strut', '1998-10-30'],
    ['Honky Tonk Women', '1998-11-06'],
  ].map(([title, aired], index) => ({
    id: 46 + index,
    number: index + 1,
    title,
    duration: '24 min',
    aired,
    imageUrl: `/media/episode/${46 + index}/thumbnail`,
    altImageText: `Image for Episode ${index + 1}: ${title}`,
    release: null,
  })),
}
