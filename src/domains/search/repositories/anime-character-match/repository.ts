/**
 * Character recognition signal of the LLM entry resolution (S23): how many of
 * the character names the model recognised appear in each anime's cast.
 *
 * @module domains/search/repositories/anime-character-match/repository
 */
import { db } from '@db/client'
import { animeCharacter } from '@db/schemas/anime-entity-relations'
import { character } from '@db/schemas/character'
import { dbError } from '@shared/errors/db-errors'
import { and, inArray, sql } from 'drizzle-orm'
import { mainCharacters } from './main-characters'

/** Most names considered per lookup. */
export const MAX_CHARACTER_NAMES = 8

/**
 * Lowercased spellings a recognised name can have in the catalog: as written
 * and "Last, First" for a two-word name (MAL order).
 */
export function nameVariants(names: string[]): string[] {
  const out = new Set<string>()
  for (const raw of names.slice(0, MAX_CHARACTER_NAMES)) {
    const name = raw.trim().toLowerCase()
    if (!name) continue
    out.add(name)
    const words = name.split(/\s+/)
    if (words.length === 2) out.add(`${words[1]}, ${words[0]}`)
  }
  return [...out]
}

/** Repository of character-name matches per anime. */
export const animeCharacterMatchRepository = {
  /** Main character names per anime (S24); see {@link mainCharacters}. */
  mainCharacters,

  /**
   * Distinct characters of each anime in `animeIds` whose name (or kanji
   * name) equals one of `names` (case-insensitive).
   *
   * @returns Matches per anime id; ids without a match are absent
   * @throws {InfraError} On database failure (`ANIME_CHARACTER_MATCH`)
   */
  async countCharacterMatches(
    animeIds: number[],
    names: string[]
  ): Promise<Map<number, number>> {
    const variants = nameVariants(names)
    if (animeIds.length === 0 || variants.length === 0) return new Map()
    try {
      const rows = await db
        .select({
          animeId: animeCharacter.animeId,
          hits: sql<number>`count(DISTINCT ${character.malId})`.mapWith(Number),
        })
        .from(animeCharacter)
        .innerJoin(
          character,
          sql`${character.malId} = ${animeCharacter.characterId}`
        )
        .where(
          and(
            inArray(animeCharacter.animeId, animeIds),
            sql`(lower(${character.name}) IN (${sql.join(
              variants.map((v) => sql`${v}`),
              sql`, `
            )}) OR ${character.nameKanji} IN (${sql.join(
              variants.map((v) => sql`${v}`),
              sql`, `
            )}))`
          )
        )
        .groupBy(animeCharacter.animeId)
      return new Map(rows.map((r) => [r.animeId, r.hits]))
    } catch (error) {
      throw dbError('ANIME_CHARACTER_MATCH', { count: animeIds.length }, error)
    }
  },
}
