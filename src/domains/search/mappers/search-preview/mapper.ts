/**
 * Maps raw preview rows to the `GET /api/search/preview` payloads.
 *
 * @module domains/search/services/search-preview/mapper
 */
import { SEARCH_PREVIEW_MUSIC_HERO_WIDTH } from '@search/constants'
import type {
  PreviewRowByType,
  SearchPreviewType,
} from '@search/repositories/search-preview'
import type { SearchPreview } from '@search/schemas/search-preview-schema'
import {
  animePoster,
  mangaCover,
  portrait,
  songCover,
  withAnimePosters,
  withMangaCovers,
  withSongMedia,
} from './images'

type Mappers = {
  [Type in SearchPreviewType]: (
    row: PreviewRowByType[Type],
    id: number
  ) => Extract<SearchPreview, { type: Type }>
}

const MAPPERS: Mappers = {
  anime: (row, id) => ({
    type: 'anime',
    ...row,
    imageUrl: animePoster(id, 'large'),
  }),
  manga: ({ adaptation, ...row }, id) => ({
    type: 'manga',
    ...row,
    imageUrl: mangaCover(id, 'large'),
    adaptation: adaptation ? (withAnimePosters([adaptation])[0] ?? null) : null,
  }),
  music: (row, id) => ({
    type: 'music',
    ...row,
    imageUrl: songCover(id, SEARCH_PREVIEW_MUSIC_HERO_WIDTH),
    moreByArtist: row.moreByArtist.map(withSongMedia),
  }),
  characters: (row, id) => ({
    type: 'characters',
    ...row,
    imageUrl: portrait('character', id, 'large'),
    appearances: withAnimePosters(row.appearances),
  }),
  artists: ({ malId, ...row }) => ({
    type: 'artists',
    ...row,
    imageUrl: malId == null ? null : portrait('staff', malId, 'large'),
    topSongs: row.topSongs.map(withSongMedia),
  }),
  staff: (row, id) => ({
    type: 'staff',
    ...row,
    imageUrl: portrait('staff', id, 'large'),
    knownFor: row.knownFor.map((role) => ({
      ...role,
      imageUrl: portrait('character', role.characterId, 'small'),
    })),
  }),
  studios: (row) => ({
    type: 'studios',
    ...row,
    notableWorks: withAnimePosters(row.notableWorks),
  }),
  magazines: (row) => ({
    type: 'magazines',
    ...row,
    topManga: withMangaCovers(row.topManga),
  }),
}

/**
 * Adds the media URLs of one preview row.
 *
 * @param type - Catalog of the row
 * @param id - Id of the previewed record
 * @param row - Raw row of {@link searchPreviewRepository}
 */
export const mapSearchPreview = <Type extends SearchPreviewType>(
  type: Type,
  id: number,
  row: PreviewRowByType[Type]
): SearchPreview => MAPPERS[type](row, id)
