/**
 * Builds the card list of the manga Related section.
 *
 * @module domains/manga/components/manga-related/helpers
 */
import type { Locale } from '@shared/i18n/locales'
import { localizeValue } from '@shared/i18n/format'
import type { AnimeCard } from '@anime/types'
import type { MangaRelatedWork } from '@manga/mappers/manga-related'
import {
  mapMangaListRows,
  mapAnimeListRows,
  type SearchResultRow,
} from '@search/mappers/search-result-row'

/** Label of an anime card: the work it adapts is the viewed one. */
const ANIME_RELATION_LABEL = 'Anime'

/** One card of the section: an anime poster or a printed-work cover. */
export type RelatedItem =
  | { key: string; label: string; anime: AnimeCard; row?: undefined }
  | { key: string; label: string; row: SearchResultRow; anime?: undefined }

/**
 * Anime first (the adaptations), then the related printed works in relation
 * order.
 *
 * @param anime - Anime cards the work relates to
 * @param works - Related printed works with their relation
 */
export const buildRelatedItems = (
  anime: AnimeCard[],
  works: MangaRelatedWork[]
): RelatedItem[] => {
  const rows = mapMangaListRows(works.map(({ manga }) => manga))
  return [
    ...anime.map((card) => ({
      key: `anime-${card.malId}`,
      label: ANIME_RELATION_LABEL,
      anime: card,
    })),
    ...works.map(({ relation }, index) => ({
      key: `manga-${rows[index].key}`,
      label: relation,
      row: rows[index],
    })),
  ]
}

/** The same items as catalog list rows, the relation leading the meta line. */
export const toRelatedRows = (
  items: RelatedItem[],
  locale?: Locale
): SearchResultRow[] =>
  items.map(({ label, anime, row }) => {
    const base = anime ? mapAnimeListRows([anime])[0] : row
    return {
      ...base,
      meta: [localizeValue(locale, label), base.meta]
        .filter(Boolean)
        .join(' · '),
    }
  })
