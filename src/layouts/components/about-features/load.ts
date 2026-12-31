/**
 * Data of the About page: catalog sizes and the top anime, manga and songs.
 *
 * @module layouts/components/about-features/load
 * @remarks
 * Every source is loaded in parallel and is independent, so one that fails
 * hides its block instead of failing the page.
 */
import { animeListService } from '@anime/services/anime-list'
import { buildAboutStats } from '@components/about'
import { mangaListService } from '@manga/services'
import { musicListService } from '@music/services/music-list'
import {
  mapMangaListRows,
  mapSearchResultRows,
} from '@search/mappers/search-result-row'
import { catalogStatsService } from '@search/services/catalog-stats'
import { localizeValue } from '@shared/i18n/format'
import { logger } from '@utils/logger-util'
import { toLqipUrl, toSizedMediaUrl } from '@utils/media-variant'

const ok = <T>(
  result: PromiseSettledResult<T>,
  name: string
): T | undefined => {
  if (result.status === 'fulfilled') return result.value
  logger.warn({ error: result.reason }, `[ABOUT] ${name} unavailable`)
  return undefined
}

/** Loads and shapes everything the About blocks draw. */
export const loadAboutPage = async (locale: App.Locals['locale']) => {
  const top = { page: 1, limit: 16, sort: 'popularity' } as const
  const topThree = { page: 1, limit: 3, sort: 'popularity' } as const
  const [counts, anime, manga, music] = await Promise.allSettled([
    catalogStatsService.getCounts(),
    animeListService.getAnimeListItems(top),
    mangaListService.getMangaListItems(topThree),
    musicListService.getMusicListItems(topThree),
  ])
  const animeCards = ok(anime, 'anime')?.value ?? []
  const toMock = (card: (typeof animeCards)[number]) => ({
    title: card.title,
    imageUrl: toSizedMediaUrl(card.imageUrl, 480),
    smallImageUrl: toLqipUrl(card.imageUrl),
    meta: localizeValue(
      locale,
      [card.type, card.year || undefined].filter(Boolean).join(' · ')
    ),
  })
  return {
    stats: buildAboutStats(
      ok(counts, 'stats') ?? { anime: 0, manga: 0, music: 0, character: 0 }
    ),
    catalogCards: animeCards.slice(8, 12),
    playerAnime: animeCards[12] && toMock(animeCards[12]),
    partyAnime: animeCards[13] && toMock(animeCards[13]),
    listItems: animeCards.slice(4, 8).map(toMock),
    mangaRows: mapMangaListRows((ok(manga, 'manga')?.value ?? []).slice(0, 3)),
    songRows: mapSearchResultRows({
      type: 'music',
      list: (ok(music, 'music')?.value ?? []).slice(0, 3),
      total: 3,
    }),
  }
}

/** What {@link loadAboutPage} returns. */
export type AboutPageData = Awaited<ReturnType<typeof loadAboutPage>>
