/**
 * Main characters per anime (S24): the metadata line of the grounded LLM
 * disambiguation names the first few `Main` characters of each entry.
 *
 * @module domains/search/repositories/anime-character-match/main-characters
 */
import { db } from '@db/client'
import { animeCharacter } from '@db/schemas/anime-entity-relations'
import { character } from '@db/schemas/character'
import { dbError } from '@shared/errors/db-errors'
import { and, desc, eq, inArray, sql } from 'drizzle-orm'

/**
 * Names (most favourited first, at most `perAnime`) of the `Main` characters
 * of each anime in `animeIds`; anime without any are absent.
 *
 * @throws {InfraError} On database failure (`ANIME_MAIN_CHARACTERS`)
 */
export async function mainCharacters(
  animeIds: number[],
  perAnime = 3
): Promise<Map<number, string[]>> {
  if (animeIds.length === 0) return new Map()
  try {
    const rows = await db
      .select({ animeId: animeCharacter.animeId, name: character.name })
      .from(animeCharacter)
      .innerJoin(
        character,
        sql`${character.malId} = ${animeCharacter.characterId}`
      )
      .where(
        and(
          inArray(animeCharacter.animeId, animeIds),
          eq(animeCharacter.role, 'Main')
        )
      )
      .orderBy(desc(sql`coalesce(${character.favorites}, 0)`), character.malId)
    const out = new Map<number, string[]>()
    for (const { animeId, name } of rows) {
      const names = out.get(animeId) ?? []
      if (names.length < perAnime) out.set(animeId, [...names, name])
    }
    return out
  } catch (error) {
    throw dbError('ANIME_MAIN_CHARACTERS', { count: animeIds.length }, error)
  }
}
