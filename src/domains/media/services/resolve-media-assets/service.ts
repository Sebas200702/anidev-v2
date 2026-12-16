/**
 * Loads media assets for a semantic path from entity repositories.
 *
 * @module domains/media/services/resolve-media-assets/service
 */
import { ErrorCodes } from '@shared/errors/codes'
import { DomainError } from '@shared/errors/app-error'
import { animeMediaRepository } from '@media/repositories/anime-media'
import { mangaMediaRepository } from '@media/repositories/manga-media'
import { characterMediaRepository } from '@media/repositories/character-media'
import { staffMediaRepository } from '@media/repositories/staff-media'
import { producerMediaRepository } from '@media/repositories/producer-media'
import { episodeMediaRepository } from '@media/repositories/episode-media'
import { MUSIC_COVER_MEDIA_TYPE } from '@media/constants'
import { animeMusicRepository } from '@music/repositories/anime-music'
import { musicCoverService } from '@music/services/music-cover'
import { MediaType } from '@media/types/media-types'
import { resolveMusicFiles } from './music-sources'
import { resolveMangaVolumeCover } from './manga-volume'
import type { MediaAsset, SemanticMediaPath } from '@media/types/media-types'

/**
 * Loads all media assets for the entity described by a semantic media path.
 *
 * @param params - Parsed path with `entityType`, `entityId`, and `mediaType`
 * @returns Media assets from the appropriate domain repository
 * @throws {DomainError} When `params.entityType` is unsupported — code `INVALID_IMAGE_PATH`, maps to HTTP 400
 */
/** Poster sizes, best first, for a song cover borrowed from its anime. */
const POSTER_SIZE_RANK: Record<string, number> = { large: 0, default: 1 }

/**
 * Posters of the song's anime as `cover` assets, largest first.
 *
 * @remarks The fallback when no store has art for the song, so fewer songs
 * fall to the placeholder. A failed lookup means no fallback, not an error.
 */
const resolveAnimePosterCover = async (
  musicId: number
): Promise<MediaAsset[]> => {
  try {
    const [first] = await animeMusicRepository.findFirstAnimeByMusicIds([
      musicId,
    ])
    if (!first) return []
    const posters = await animeMediaRepository.getMediaByEntityAndType({
      mediaType: MediaType.POSTER,
      animeId: first.malId,
    })
    const rank = ({ size }: MediaAsset) => POSTER_SIZE_RANK[size ?? ''] ?? 2
    return [...posters]
      .sort((a, b) => rank(a) - rank(b))
      .map((poster) => ({
        ...poster,
        mediaType: MUSIC_COVER_MEDIA_TYPE,
        size: 'default',
      }))
  } catch {
    return []
  }
}

/**
 * The song's `cover`: store art from the cover service, else its anime's
 * poster; none when neither exists.
 */
const resolveMusicCover = async (musicId: number): Promise<MediaAsset[]> => {
  const src = await musicCoverService.resolveCoverUrl(musicId)
  if (!src) return await resolveAnimePosterCover(musicId)
  return [
    { id: musicId, mediaType: MUSIC_COVER_MEDIA_TYPE, src, size: 'default' },
  ]
}

export const resolveMediaAssets = async (
  params: SemanticMediaPath
): Promise<MediaAsset[]> => {
  if (params.entityType === 'anime') {
    return await animeMediaRepository.getMediaByEntityAndType({
      mediaType: params.mediaType,
      animeId: params.entityId,
    })
  }

  if (params.entityType === 'manga' && params.mediaType === MediaType.VOLUME) {
    return await resolveMangaVolumeCover(params.entityId, params.mediaId)
  }

  if (params.entityType === 'manga') {
    return await mangaMediaRepository.getMediaByEntityAndType({
      mediaType: params.mediaType,
      mangaId: params.entityId,
    })
  }

  if (params.entityType === 'character') {
    return await characterMediaRepository.getMediaByEntityAndType({
      mediaType: params.mediaType,
      characterId: params.entityId,
    })
  }

  if (params.entityType === 'staff') {
    return await staffMediaRepository.getMediaByEntityAndType({
      mediaType: params.mediaType,
      staffId: params.entityId,
    })
  }

  if (params.entityType === 'studio') {
    return await producerMediaRepository.getMediaByEntityAndType({
      mediaType: params.mediaType,
      producerId: params.entityId,
    })
  }

  if (params.entityType === 'episode') {
    return await episodeMediaRepository.getMediaByEntityAndType({
      mediaType: params.mediaType,
      episodeId: params.entityId,
    })
  }

  if (
    params.entityType === 'music' &&
    params.mediaType === MUSIC_COVER_MEDIA_TYPE
  ) {
    return await resolveMusicCover(params.entityId)
  }

  if (params.entityType === 'music') {
    return await resolveMusicFiles({
      mediaType: params.mediaType,
      musicId: params.entityId,
      version: params.version,
      resolution: params.resolution,
    })
  }

  throw new DomainError(
    ErrorCodes.INVALID_IMAGE_PATH,
    'Unsupported media entity type',
    { params }
  )
}
