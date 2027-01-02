/**
 * What surrounds a manga: adaptations, order, relatives and cast.
 *
 * @module domains/tv/services/tv-extras/manga
 */
import { mangaPageService } from '@manga/services/manga-page'
import { catalogDictionary, catalogLabel } from '@shared/i18n/catalog'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import {
  mapCastCards,
  mapRelatedCard,
  TV_RELATED_LIMIT,
  type TvRailData,
} from '@tv/utils/card-data'
import { quietly, withCards } from './quietly'

/** Rows under the chapters of a manga; never throws. */
export const loadMangaExtras = async (
  malId: number,
  locale?: Locale
): Promise<TvRailData[]> => {
  const t = translator(locale)
  const catalog = catalogDictionary(locale)
  const page = await quietly('manga', mangaPageService.getMangaPage(malId))
  if (!page) return []
  const { relatedAnime, relatedWorks, readingOrder, characters } = page.value
  const inOrder = new Set(readingOrder.map((entry) => entry.malId))
  return withCards([
    {
      title: t('Anime adaptations'),
      items: relatedAnime
        .slice(0, TV_RELATED_LIMIT)
        .map((anime) =>
          mapRelatedCard('anime', anime, String(anime.year || ''))
        ),
    },
    {
      title: t('Reading order'),
      items: readingOrder.map((entry) => ({
        ...mapRelatedCard(
          'manga',
          entry,
          `${entry.position} · ${catalogLabel(catalog, entry.meta)}`
        ),
        isCurrent: entry.isCurrent,
      })),
    },
    {
      title: t('Related'),
      items: relatedWorks
        .filter(({ manga }) => !inOrder.has(manga.malId))
        .slice(0, TV_RELATED_LIMIT)
        .map(({ relation, manga }) =>
          mapRelatedCard('manga', manga, catalogLabel(catalog, relation))
        ),
    },
    {
      title: t('Characters'),
      items: mapCastCards(characters, (role) => catalogLabel(catalog, role)),
    },
  ])
}
