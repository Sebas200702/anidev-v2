/**
 * Maps raw preview rows to the `GET /api/search/preview` payloads.
 *
 * @module domains/search/mappers/search-preview/mapper
 */
import { toArtistImageUrl } from '@media/mappers/artist-gallery'
import { toStaffPortraitId } from '@music/utils/same-person'
import { SEARCH_PREVIEW_MUSIC_HERO_WIDTH } from '@search/constants'
import type { PreviewRowByType, SearchPreviewType } from '@search/types'
import type { SearchPreview } from '@search/schemas/search-preview-schema'
import {
  buildAnimePosterUrl,
  buildMangaCoverUrl,
  buildPortraitUrl,
  buildSongCoverUrl,
  withAnimePosters,
  withMangaCovers,
  withSongMedia,
} from './helpers'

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
    imageUrl: buildAnimePosterUrl(id, 'large'),
  }),
  manga: ({ adaptation, ...row }, id) => ({
    type: 'manga',
    ...row,
    imageUrl: buildMangaCoverUrl(id, 'large'),
    adaptation: adaptation ? (withAnimePosters([adaptation])[0] ?? null) : null,
  }),
  music: (row, id) => ({
    type: 'music',
    ...row,
    imageUrl: buildSongCoverUrl(id, SEARCH_PREVIEW_MUSIC_HERO_WIDTH),
    moreByArtist: row.moreByArtist.map(withSongMedia),
  }),
  characters: (row, id) => ({
    type: 'characters',
    ...row,
    imageUrl: buildPortraitUrl('character', id, 'large'),
    appearances: withAnimePosters(row.appearances),
  }),
  artists: ({ artistId, malId, artistName, staff, media, ...row }, id) => {
    const staffId = toStaffPortraitId(artistName, malId, staff)
    return {
      type: 'artists',
      ...row,
      imageUrl:
        toArtistImageUrl(artistId ?? id, media) ??
        (staffId === null ? null : buildPortraitUrl('staff', staffId, 'large')),
      topSongs: row.topSongs.map(withSongMedia),
    }
  },
  staff: (row, id) => ({
    type: 'staff',
    ...row,
    imageUrl: buildPortraitUrl('staff', id, 'large'),
    knownFor: row.knownFor.map((role) => ({
      ...role,
      imageUrl: buildPortraitUrl('character', role.characterId, 'small'),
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
