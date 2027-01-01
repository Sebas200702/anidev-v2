/**
 * What surrounds an anime: seasons, relatives, songs and cast.
 *
 * @module domains/tv/services/tv-extras/anime
 */
import { animeMusicService } from '@anime/services/anime-music'
import { loadAnimeDetailSections } from '@anime/utils/load-anime-detail-sections'
import { mangaFullService } from '@manga/services/manga-full'
import type { MangaFullDetails } from '@manga/types'
import { catalogDictionary, catalogLabel } from '@shared/i18n/catalog'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import {
  mapCastCards,
  mapOrderCards,
  mapRelatedCard,
  mapThemeCards,
  TV_RELATED_LIMIT,
  type TvRailData,
} from '@tv/utils/card-data'
import { quietly, withCards } from './quietly'

export interface TvAnimeExtras {
  rails: TvRailData[]
  /** Studio that made it, for its page. */
  studio?: { malId: number; name: string }
  hasTrailer: boolean
}

const THEME_NAMES = {
  opening: 'Opening {order}',
  ending: 'Ending {order}',
  unknown: 'Theme {order}',
} as const

const toCover = (manga: MangaFullDetails) => ({
  ...manga,
  imageUrl: manga.imageUrl ?? '',
})

/** Rows under the episodes of an anime; never throws. */
export const loadAnimeExtras = async (
  malId: number,
  locale?: Locale
): Promise<TvAnimeExtras> => {
  const t = translator(locale)
  const catalog = catalogDictionary(locale)
  const [sections, music] = await Promise.all([
    quietly('sections', loadAnimeDetailSections(malId)),
    quietly(
      'music',
      animeMusicService.getMusicPage({
        malId,
        page: 1,
        limit: TV_RELATED_LIMIT,
      })
    ),
  ])
  const order = sections?.timeline?.main ?? []
  const inOrder = new Set(order.map((entry) => entry.malId))
  const source = sections?.sourceManga
    ? await quietly(
        'source',
        mangaFullService.getMangaFullByMalId(sections.sourceManga.malId)
      )
    : null
  const related = (sections?.related ?? [])
    .filter(({ anime }) => !inOrder.has(anime.malId))
    .slice(0, TV_RELATED_LIMIT)
    .map(({ relation, anime }) =>
      mapRelatedCard('anime', anime, catalogLabel(catalog, relation))
    )
  return {
    hasTrailer: Boolean(
      sections?.full.trailer ?? sections?.full.trailerYoutubeId
    ),
    studio: sections?.full.producers.find(({ role }) => role === 'studio'),
    rails: withCards([
      {
        title: t('Watch order'),
        items: order.length > 1 ? mapOrderCards(order) : [],
      },
      {
        title: t('Related'),
        items: source
          ? [
              mapRelatedCard('manga', toCover(source.value), t('Manga')),
              ...related,
            ]
          : related,
      },
      {
        title: t('Openings & endings'),
        items: mapThemeCards(music?.value.list ?? [], ({ type, order: at }) =>
          t(THEME_NAMES[type], { order: at })
        ),
      },
      {
        title: t('Characters'),
        items: mapCastCards(sections?.characters ?? [], (role) =>
          catalogLabel(catalog, role)
        ),
      },
    ]),
  }
}
