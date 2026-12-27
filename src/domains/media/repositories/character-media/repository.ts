/**
 * @module domains/media/repositories/character-media/repository
 * @remarks Database access for character media assets stored in the `characterMedia` table.
 */
import { db } from '@db/client'
import { characterMedia } from '@db/schemas/character-media'
import { wrapDb } from '@shared/errors/db-errors'
import { and, asc, eq, inArray } from 'drizzle-orm'
import type { MediaAsset } from '@media/types/media-types'
import type { GetCharacterMediaByTypeParams } from './types'

/**
 * Reads media assets linked to character records.
 *
 * @remarks Queries return {@link MediaAsset} rows used by {@link resolveMediaAssets} when
 * resolving semantic paths for {@link MediaEntity.CHARACTER}.
 * @see {@link mediaService.resolveMedia} for downstream filtering and selection
 * @example
 * ```typescript
 * const icons = await characterMediaRepository.getMediaByEntityAndType({
 *   characterId: 100,
 *   mediaType: 'icon',
 * })
 * ```
 */
export const characterMediaRepository = {
  /**
   * Loads media assets for multiple character IDs.
   *
   * @remarks Returns an empty array immediately when `characterIds` is empty.
   * @param characterIds - Internal character identifiers
   * @returns {@link MediaAsset} rows for the requested characters
   * @throws {DbError} When the database query fails
   * @see {@link characterMediaRepository.getMediaByEntityAndType} for typed single-entity lookup
   * @example
   * ```typescript
   * const media = await characterMediaRepository.getMediaByCharacterIds([1, 2, 3])
   * ```
   */
  async getMediaByCharacterIds(characterIds: number[]): Promise<MediaAsset[]> {
    if (!characterIds.length) return []

    return wrapDb(
      '[GET_MEDIA_BY_CHARACTER_IDS]',
      { characterIds },
      async () => {
        return await db
          .select()
          .from(characterMedia)
          .where(inArray(characterMedia.characterId, characterIds))
      }
    )
  },

  /**
   * Loads media assets for a character filtered by media type.
   *
   * @remarks Results are ordered ascending by `id` for deterministic index selection.
   * @param params - Character ID and media type filter
   * @returns Matching {@link MediaAsset} rows ordered by ID
   * @throws {DbError} When the database query fails
   * @see {@link mapIndexedMediaAsset} for 1-based asset selection
   * @example
   * ```typescript
   * const posters = await characterMediaRepository.getMediaByEntityAndType({
   *   characterId: 100,
   *   mediaType: 'poster',
   * })
   * ```
   */
  async getMediaByEntityAndType({
    mediaType,
    characterId,
  }: GetCharacterMediaByTypeParams): Promise<MediaAsset[]> {
    return wrapDb(
      '[GET_MEDIA_BY_CHARACTER_ID_AND_TYPE]',
      { mediaType, characterId },
      async () => {
        return await db
          .select()
          .from(characterMedia)
          .orderBy(asc(characterMedia.id))
          .where(
            and(
              eq(characterMedia.characterId, characterId),
              eq(characterMedia.mediaType, mediaType)
            )
          )
      }
    )
  },

  /**
   * Loads every asset of one character, preferred first (`priority`, `id`).
   *
   * @throws {DbError} When the database query fails
   */
  async getMediaByCharacterId(characterId: number): Promise<MediaAsset[]> {
    return wrapDb('[getMediaByCharacterId]', { characterId }, async () => {
      return await db
        .select({
          id: characterMedia.id,
          mediaType: characterMedia.mediaType,
          src: characterMedia.src,
          size: characterMedia.size,
          duplicateOf: characterMedia.duplicateOf,
        })
        .from(characterMedia)
        .where(eq(characterMedia.characterId, characterId))
        .orderBy(asc(characterMedia.priority), asc(characterMedia.id))
    })
  },
}
