/**
 * Watch order of a franchise with two "Part 3" entries (2014 and 2015), the
 * case that makes a name-only list confusing.
 *
 * @module domains/anime/fixtures/anime-watch-order
 */
import type { AnimeWatchOrderEntry } from '@anime/types'
import { buildCatalogHref } from '@utils/entity-route'

const entry = (
  position: number,
  malId: number,
  title: string,
  premiered: string,
  episodes: number,
  isCurrent = false
): AnimeWatchOrderEntry => ({
  position,
  malId,
  title,
  titleEnglish: null,
  type: 'TV',
  episodes,
  status: 'Finished Airing',
  premiered,
  smallImageUrl: `/media/anime/${malId}/poster/small/1?source=myanimelist`,
  href: buildCatalogHref('anime', malId, title),
  isCurrent,
})

export const animeWatchOrderFixture: AnimeWatchOrderEntry[] = [
  entry(1, 14719, 'JoJo no Kimyou na Bouken (TV)', 'Fall 2012', 26),
  entry(
    2,
    20899,
    'JoJo no Kimyou na Bouken Part 3: Stardust Crusaders',
    'Spring 2014',
    24
  ),
  entry(
    3,
    26055,
    'JoJo no Kimyou na Bouken Part 3: Stardust Crusaders 2nd Season',
    'Winter 2015',
    24,
    true
  ),
  entry(
    4,
    31933,
    'JoJo no Kimyou na Bouken Part 4: Diamond wa Kudakenai',
    'Spring 2016',
    39
  ),
  entry(
    5,
    37991,
    'JoJo no Kimyou na Bouken Part 5: Ougon no Kaze',
    'Fall 2018',
    39
  ),
]
