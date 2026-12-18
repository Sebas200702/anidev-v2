/**
 * Catalog reads behind the profile image pickers.
 *
 * @module domains/user/repositories/profile-gallery/cast-repository
 */
import { safeAnimeFloor } from '@anime/repositories/parental-floor'
import { db } from '@db/client'
import { anime } from '@db/schemas/anime'
import { animeCharacter } from '@db/schemas/anime-entity-relations'
import { character } from '@db/schemas/character'
import { characterMedia } from '@db/schemas/character-media'
import { PROVISIONAL_NAME_PATTERN } from '@people/repositories/shared/sql'
import { dbError } from '@shared/errors/db-errors'
import {
  and,
  asc,
  desc,
  eq,
  exists,
  inArray,
  ne,
  notLike,
  sql,
} from 'drizzle-orm'

/** Anime and cast the pickers are built from. */
export const profileGalleryCastRepository = {
  /**
   * Most popular non-adult series and films.
   *
   * @param limit - How many to read
   * @throws {InfraError} On database failures
   */
  async getPopularAnime(limit: number) {
    try {
      return await db
        .select({
          malId: anime.malId,
          title: anime.title,
          titleEnglish: anime.titleEnglish,
        })
        .from(anime)
        .where(
          and(
            safeAnimeFloor(anime.malId, anime.rating),
            inArray(anime.type, ['TV', 'Movie'])
          )
        )
        .orderBy(sql`${anime.members} DESC NULLS LAST`, asc(anime.malId))
        .limit(limit)
    } catch (error) {
      throw dbError('[GALLERY_POPULAR_ANIME]', { limit }, error)
    }
  },

  /**
   * Characters of several anime that have a portrait, most liked first.
   *
   * @remarks
   * Background roles are cameos of other series and are left out.
   * @throws {InfraError} On database failures
   */
  async getCast(animeIds: number[]) {
    if (animeIds.length === 0) return []
    try {
      return await db
        .select({
          animeId: animeCharacter.animeId,
          characterId: character.malId,
          name: character.name,
          role: animeCharacter.role,
        })
        .from(animeCharacter)
        .innerJoin(character, eq(character.malId, animeCharacter.characterId))
        .where(
          and(
            inArray(animeCharacter.animeId, animeIds),
            ne(animeCharacter.role, 'Background'),
            ne(character.name, 'Narrator'),
            eq(character.isSafe, true),
            notLike(character.name, PROVISIONAL_NAME_PATTERN),
            exists(
              db
                .select({ id: characterMedia.id })
                .from(characterMedia)
                .where(eq(characterMedia.characterId, character.malId))
            )
          )
        )
        .orderBy(
          sql`${character.favorites} DESC NULLS LAST`,
          asc(character.malId),
          desc(sql`${animeCharacter.role} = 'Main'`)
        )
    } catch (error) {
      throw dbError('[GALLERY_CAST]', { animeIds }, error)
    }
  },
}
