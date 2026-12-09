/**
 * Maps manga, music and character cards to uniform result rows.
 *
 * @module domains/search/mappers/search-result-row/mapper
 */
import type { CatalogSearchResult } from '@search/services/catalog-search'
import type { SearchResultRow } from './types'

const joinMeta = (parts: (string | number | null | undefined | false)[]) =>
  parts
    .filter(
      (part) =>
        part !== null && part !== undefined && part !== false && part !== ''
    )
    .join(' · ')

/**
 * Rows for a catalog result; anime returns `[]` because it renders as
 * `AnimeCard`s.
 */
export const mapSearchResultRows = (
  result: CatalogSearchResult
): SearchResultRow[] => {
  switch (result.type) {
    case 'manga':
      return result.list.map((card) => ({
        key: `manga-${card.malId}`,
        title: card.title,
        meta: joinMeta([
          card.type,
          card.year || null,
          card.score != null && `★ ${card.score}`,
        ]),
        imageUrl: card.smallImageUrl,
      }))
    case 'music':
      return result.list.map((card) => ({
        key: `music-${card.id}`,
        title: card.title,
        meta: joinMeta([
          card.typeCode,
          card.artists.map((artist) => artist.name).join(', '),
        ]),
      }))
    case 'characters':
      return result.list.map((card) => ({
        key: `characters-${card.malId}`,
        title: card.name,
        meta: joinMeta([
          card.nameKanji,
          card.favorites != null && `${card.favorites} favorites`,
        ]),
        imageUrl: card.imageUrl,
      }))
    default:
      return []
  }
}
