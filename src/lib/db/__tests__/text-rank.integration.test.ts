/**
 * Integration tests for the relevance tier SQL against a real Postgres.
 *
 * @module lib/db/__tests__/text-rank.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`); evaluates the tier and similarity expressions on
 * literal strings, so it needs no table rows.
 *
 * Run locally: `RUN_DB_TESTS=1 bunx vitest run text-rank.integration`
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { sql } from 'drizzle-orm'

const enabled = !!process.env.RUN_DB_TESTS

describe.skipIf(!enabled)('textMatchTierSql (integration)', () => {
  let tierOf: (text: string | null, query: string) => Promise<number>
  let similarityOf: (text: string, query: string) => Promise<number>

  beforeAll(async () => {
    await import('dotenv/config')
    const { db } = await import('@db/client')
    const { textMatchTierSql, textSimilaritySql } = await import(
      '@lib/db/text-rank'
    )
    const scalar = async (expression: ReturnType<typeof sql>) => {
      const { rows } = await db.execute<{ value: number }>(
        sql`SELECT ${expression} AS value`
      )
      return Number(rows[0]?.value)
    }
    tierOf = (text, query) =>
      scalar(textMatchTierSql(sql`${text}::text`, query))
    similarityOf = (text, query) =>
      scalar(textSimilaritySql(sql`${text}::text`, query))
  })

  it.each([
    ['Naruto', 'naruto', 0],
    ['Pokémon', 'POKEMON', 0],
    ['Hanazawa, Kana', 'kana hanazawa', 0],
    ['Re:Zero', 're zero', 0],
    ['Naruto: Shippuuden', 'naruto', 1],
    ['Pokémon Sun', 'POKEMON', 1],
    ['Pokémon Sun', 'pokem', 2],
    ['Hanazawa, Kana', 'kana', 1],
    ['Studio Pierrot', 'pierrot', 1],
    ['Pierrot Plus', 'pier', 2],
    ['Boruto: Naruto Next Generations', 'nar gen', 2],
    ['Kuro no Shoukanshi', 'shou', 2],
    ['Boushoku no Berserk', 'erse', 3],
    [null, 'naruto', 3],
  ] as const)('%s vs %s → tier %i', async (text, query, tier) => {
    expect(await tierOf(text, query)).toBe(tier)
  })

  it('scores the closer text as more similar', async () => {
    expect(await similarityOf('Yuusha', 'yuusha')).toBeGreaterThan(
      await similarityOf('Yuusha Raideen', 'yuusha')
    )
  })
})
