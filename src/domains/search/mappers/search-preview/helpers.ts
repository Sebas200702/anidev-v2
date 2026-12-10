/**
 * Media URLs of the quick-search preview panel.
 *
 * @module domains/search/mappers/search-preview/helpers
 * @remarks Built with {@link buildMediaUrl}, like the catalog cards.
 */
import { buildMediaUrl } from '@media/mappers/media-url'
import { MUSIC_COVER_WIDTH } from '@music/constants'
import type {
  PreviewSongRow,
  PreviewWorkRow,
} from '@search/repositories/search-preview'
import type {
  SearchPreviewSong,
  SearchPreviewWork,
} from '@search/schemas/search-preview-schema'

type Size = 'small' | 'large'

/** Poster of an anime (MAL source, like the anime cards). */
export const buildAnimePosterUrl = (malId: number, size: Size) =>
  buildMediaUrl({
    entity: 'anime',
    entity_id: malId,
    type: 'poster',
    size,
    source: 'myanimelist',
  })

/** Cover of a printed-media work. */
export const buildMangaCoverUrl = (malId: number, size: Size) =>
  buildMediaUrl({ entity: 'manga', entity_id: malId, type: 'cover', size })

/** Portrait of a character or a person (`staff`). */
export const buildPortraitUrl = (
  entity: 'character' | 'staff',
  malId: number,
  size: Size
) => buildMediaUrl({ entity, entity_id: malId, type: 'poster', size })

/** Song cover, list width by default. */
export const buildSongCoverUrl = (
  id: number,
  width: number = MUSIC_COVER_WIDTH
) => buildMediaUrl({ entity: 'music', type: 'cover', entity_id: id, width })

/** A song with its cover and audio preview. */
export const withSongMedia = (song: PreviewSongRow): SearchPreviewSong => ({
  ...song,
  coverUrl: buildSongCoverUrl(song.id),
  audioUrl: buildMediaUrl({
    entity: 'music',
    type: 'audio',
    entity_id: song.id,
  }),
})

/** Anime works with their small poster. */
export const withAnimePosters = (
  works: PreviewWorkRow[]
): SearchPreviewWork[] =>
  works.map((work) => ({
    ...work,
    imageUrl: buildAnimePosterUrl(work.malId, 'small'),
  }))

/** Manga works with their small cover. */
export const withMangaCovers = (works: PreviewWorkRow[]): SearchPreviewWork[] =>
  works.map((work) => ({
    ...work,
    imageUrl: buildMangaCoverUrl(work.malId, 'small'),
  }))
