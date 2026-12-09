/**
 * Related-work cards for Cowboy Bebop (malId 1), matching
 * {@link animeFullFixture}'s relations.
 *
 * @module domains/anime/fixtures/anime-related
 */
import type { AnimeCard, AnimeRelatedCard } from '@anime/types'

const card = (
  malId: number,
  title: string,
  type: string,
  year: number,
  score: number
): AnimeCard => ({
  malId,
  title,
  imageUrl: `/media/anime/${malId}/poster/large/1?source=myanimelist`,
  smallImageUrl: `/media/anime/${malId}/poster/small/1?source=myanimelist`,
  score,
  type,
  status: 'Finished Airing',
  year,
  altImageText: `Image for ${title}`,
})

export const animeRelatedFixture: AnimeRelatedCard[] = [
  {
    relation: 'Side story',
    anime: card(5, 'Cowboy Bebop: Tengoku no Tobira', 'Movie', 2001, 8.38),
  },
  {
    relation: 'Side story',
    anime: card(17205, 'Cowboy Bebop: Ein no Natsuyasumi', 'Music', 1998, 7.0),
  },
  {
    relation: 'Summary',
    anime: card(4037, 'Cowboy Bebop: Yose Atsume Blues', 'Special', 1998, 7.6),
  },
]
