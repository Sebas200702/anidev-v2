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
  let containsOf: (text: string, query: string) => Promise<number>
  let foldOf: (text: string) => Promise<string>

  beforeAll(async () => {
    await import('dotenv/config')
    const { db } = await import('@db/client')
    const { foldedContainsSql, textMatchTierSql, textSimilaritySql } =
      await import('@lib/db/text-rank')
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
    containsOf = (text, query) =>
      scalar(sql`(${foldedContainsSql(sql`${text}::text`, query)})::int`)
    foldOf = async (text) => {
      const { rows } = await db.execute<{ value: string }>(
        sql`SELECT search_fold(${text}) AS value`
      )
      return String(rows[0]?.value)
    }
  })

  it.each([
    ['Naruto', 'naruto', 0],
    ['Pokémon', 'POKEMON', 0],
    ['Pokemon', 'pokémon', 0],
    ["Hell's Paradise", 'hells paradise', 0],
    ['Ōkami Kakushi', 'okami', 1],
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

  it.each([
    ['Pokémon: Mewtwo Strikes Back', 'pokemon mewtwo'],
    ['Pokemon Sun', 'Pokémon'],
    ['Re:Zero kara Hajimeru', 're zero'],
    ['Hell’s Paradise', "hell's"],
    ['ŌKAMI KAKUSHI', 'okami'],
    ['ガンダム・ビルド', 'ガンダム ビルド'],
  ] as const)('search_fold(%j) contains %j', async (text, query) => {
    expect(await containsOf(text, query)).toBe(1)
  })

  it('folds stored text exactly like foldSearchText', async () => {
    const { foldSearchText } = await import('@lib/db/text-rank')
    for (const text of [
      'Đặng Thị: Ngọc!',
      'Love Live!☆Sunshine♪',
      'e\u0301te',
    ]) {
      expect(await foldOf(text)).toBe(foldSearchText(text))
    }
  })

  it('scores the closer text as more similar', async () => {
    expect(await similarityOf('Yuusha', 'yuusha')).toBeGreaterThan(
      await similarityOf('Yuusha Raideen', 'yuusha')
    )
  })
})
