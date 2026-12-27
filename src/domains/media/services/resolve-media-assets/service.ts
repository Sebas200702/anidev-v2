/**
 * Loads media assets for a semantic path from entity repositories.
 *
 * @module domains/media/services/resolve-media-assets/service
 */
import { magazineMediaRepository } from '@media/repositories/magazine-media'
import { ErrorCodes } from '@shared/errors/codes'
import { DomainError } from '@shared/errors/app-error'
import { animeMediaRepository } from '@media/repositories/anime-media'
import { artistMediaRepository } from '@media/repositories/artist-media'
import { mangaMediaRepository } from '@media/repositories/manga-media'
import { characterMediaRepository } from '@media/repositories/character-media'
import { staffMediaRepository } from '@media/repositories/staff-media'
import { producerMediaRepository } from '@media/repositories/producer-media'
import { episodeMediaRepository } from '@media/repositories/episode-media'
import { MUSIC_COVER_MEDIA_TYPE } from '@media/constants'
import {
  MediaType,
  type MediaAsset,
  type SemanticMediaPath,
} from '@media/types/media-types'
import { resolveMusicFiles } from './music-sources'
import { resolveMangaVolumeCover } from './manga-volume'
import { resolveMusicCover } from './music-cover'

/**
 * Loads all media assets for the entity described by a semantic media path.
 *
 * @param params - Parsed path with `entityType`, `entityId`, and `mediaType`
 * @returns Media assets from the appropriate domain repository
 * @throws {DomainError} When `params.entityType` is unsupported — code `INVALID_IMAGE_PATH`, maps to HTTP 400
 */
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

  if (params.entityType === 'artist') {
    return await artistMediaRepository.getMediaByEntityAndType({
      mediaType: params.mediaType,
      artistId: params.entityId,
    })
  }

  if (params.entityType === 'magazine') {
    return await magazineMediaRepository.getMediaByEntityAndType({
      mediaType: params.mediaType,
      magazineId: params.entityId,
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
