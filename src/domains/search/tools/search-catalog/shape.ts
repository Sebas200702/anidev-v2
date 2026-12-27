/**
 * The cards of each catalog as one small shape.
 *
 * @module domains/search/tools/search-catalog/shape
 */
import type { CatalogSearchResult } from '@search/types/catalog-search-service-types'
import type { Hit } from './schema'

const MAX_ARTISTS = 3
/** What the music cards write where a name is unknown. */
const UNNAMED = new Set(['Unknown Title', 'Unknown Artist'])

const named = (name: string) => (UNNAMED.has(name) ? null : name)

export const toHits = (page: CatalogSearchResult): Hit[] => {
  switch (page.type) {
    case 'anime':
    case 'manga':
      return page.list.map((card) => ({
        id: card.malId,
        name: card.title,
        alternativeName: card.titleEnglish || card.titleJapanese || null,
        type: card.type,
        year: card.year,
      }))
    case 'music':
      return page.list.map((card) => ({
        id: card.id,
        name: named(card.title),
        type: card.type === 'unknown' ? null : card.type,
        artists: card.artists
          .map((artist) => artist.name)
          .filter((name) => !UNNAMED.has(name))
          .slice(0, MAX_ARTISTS),
      }))
    case 'characters':
      return page.list.map((card) => ({
        id: card.malId,
        name: card.name,
        alternativeName: card.nameKanji,
        role: card.role,
        work: card.anime?.title,
      }))
    case 'artists':
      return page.list.map((card) => ({
        id: card.id,
        name: named(card.name),
        song: card.topSong?.title,
        work: card.topSong?.animeTitle,
      }))
    case 'staff':
      return page.list.map((card) => ({
        id: card.malId,
        name: card.name,
        role: card.kind,
        birthday: card.birthday,
      }))
    case 'studios':
      return page.list.map((card) => ({
        id: card.malId,
        name: card.name,
        role: card.role,
        established: card.established,
      }))
    case 'magazines':
      return page.list.map((card) => ({
        id: card.malId,
        name: card.name,
        work: card.topManga?.title,
      }))
  }
}
