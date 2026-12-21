/**
 * Data access for character records.
 *
 * @module domains/anime/repositories/character/repository
 */
import { db } from '@db/client'
import { dbConfig } from '@db/config'
import { character } from '@db/schemas/character'
import { eq, inArray } from 'drizzle-orm'
import type { CharacterDB } from '@anime/types'
import { wrapDb } from '@shared/errors/db-errors'

/**
 * Repository for querying character rows from the database.
 *
 * @remarks
 * **Table:** `character` (PK `mal_id`)
 *
 * @see {@link animeCharacterService}
 * @see {@link mapAnimeCharacters}
 */
export const characterRepository = {
  /**
   * Loads a single character row by MAL ID.
   *
   * @param malId - Character MAL ID
   * @returns {@link CharacterDB} or `undefined`
   *
   * @throws {InfraError} (`[GET_BY_MAL_ID]`)
   */
  async getByMalId(malId: number): Promise<CharacterDB | undefined> {
    return wrapDb('[GET_BY_MAL_ID]', { malId }, async () => {
      const [result] = await db
        .select()
        .from(character)
        .where(eq(character.malId, malId))
      return result
    })
  },

  /**
   * Loads multiple character rows by MAL IDs.
   *
   * @param malIds - Character MAL IDs from {@link animeCharacterRepository}
   * @returns Matching rows; `[]` when `malIds` is empty (short-circuit, no query)
   *
   * @throws {InfraError} (`[GET_MANY_BY_MAL_IDS]`)
   */
  async getManyByMalIds(malIds: number[]): Promise<CharacterDB[]> {
    return wrapDb('[GET_MANY_BY_MAL_IDS]', { malIds }, async () => {
      if (!malIds.length) return []
      return await db
        .select()
        .from(character)
        .where(inArray(character.malId, malIds))
    })
  },

  /**
   * Loads only the columns the cast list needs (no `about` bio).
   *
   * @param malIds - Character MAL IDs from the cast join rows
   * @returns `malId`, `name`, `nameKanji` rows, chunked `IN` lookups
   *
   * @throws {InfraError} (`[GET_CAST_BY_MAL_IDS]`)
   */
  async getCastByMalIds(
    malIds: number[]
  ): Promise<Pick<CharacterDB, 'malId' | 'name' | 'nameKanji'>[]> {
    return wrapDb('[GET_CAST_BY_MAL_IDS]', { malIds }, async () => {
      if (!malIds.length) return []
      const chunks: number[][] = []
      for (let i = 0; i < malIds.length; i += dbConfig.chunkSize) {
        chunks.push(malIds.slice(i, i + dbConfig.chunkSize))
      }
      const rows = await Promise.all(
        chunks.map((chunk) =>
          db
            .select({
              malId: character.malId,
              name: character.name,
              nameKanji: character.nameKanji,
            })
            .from(character)
            .where(inArray(character.malId, chunk))
        )
      )
      return rows.flat()
    })
  },
}
