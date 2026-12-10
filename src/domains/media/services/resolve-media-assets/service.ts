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
import { musicMediaRepository } from '@media/repositories/music-media'
import { MUSIC_COVER_MEDIA_TYPE } from '@media/constants'
import { musicCoverService } from '@music/services/music-cover'
import type { MediaAsset, SemanticMediaPath } from '@media/types/media-types'

/**
 * Loads all media assets for the entity described by a semantic media path.
 *
 * @param params - Parsed path with `entityType`, `entityId`, and `mediaType`
 * @returns Media assets from the appropriate domain repository
 * @throws {DomainError} When `params.entityType` is unsupported — code `INVALID_IMAGE_PATH`, maps to HTTP 400
 */
/** One `cover` asset from the song cover service; none when it has no art. */
const resolveMusicCover = async (musicId: number): Promise<MediaAsset[]> => {
  const src = await musicCoverService.resolveCoverUrl(musicId)
  if (!src) return []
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
    return await musicMediaRepository.getMediaByEntityAndType({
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
