/**
 * Integration: the match tier that folds a text once ranks every title like
 * the expression it replaced.
 *
 * @module lib/db/__tests__/text-rank-tier.integration
 * @remarks Opt-in (`RUN_DB_TESTS`); reads only.
 */
import { sql, type SQL } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS

/** Titles of every tier, so an unseeded catalog still compares something. */
const PROBES = [
  'One Piece',
  'Piece One',
  'One Piece Film: Red',
  'Stone Pieces',
  'Pokémon',
  "Hell's Paradise",
  'Re:Zero',
  'ワンピース',
  'Season 2 (Movie)',
]

const QUERIES = [
  'one piece',
  'naruto',
  'on',
  'the',
  'k on',
  '91 days',
  'attack on titan',
  'fullmetal alchemist brotherhood',
  'that time i got reincarnated as a slime',
  'kono subarashii sekai ni shukufuku wo',
  'shingeki no kyojin',
  'ワンピース',
  '進撃の巨人',
  '鬼滅の刃',
  '呪術',
  'ナルト',
  '君の名は',
  'narutp',
  'fulmetal alchemist',
  'one peice',
  'steins gate',
  're zero',
  "hell's paradise",
  'pokemon',
  'Pokémon',
  'mob psycho 100',
  'sword art online',
  'love',
  'movie',
  'season 2',
  'zzzzqqqq',
]

describe.skipIf(!enabled)(
  'match tier (integration)',
  { timeout: 60_000 },
  () => {
    it.each(QUERIES)('tiers every title of "%s" as before', async (query) => {
      const { db } = await import('@db/client')
      const rank = await import('@lib/db/text-rank')
      const text = sql.raw('t.title')
      const { key, words } = rank.buildSearchTerms(query)
      const fold = rank.searchFoldSql(text)
      const all = (edge: (word: string) => string): SQL =>
        sql.join(
          words.map(
            (w) => sql`${text} ~* ${edge(rank.accentTolerantPattern(w))}`
          ),
          sql` AND `
        )
      const prefix = all((word) => `${rank.WORD_START}${word}`)
      const whole = all((word) => `${rank.WORD_START}${word}${rank.WORD_END}`)
      const legacy = sql`CASE WHEN ${text} IS NULL OR NOT (${prefix}) THEN 3
      WHEN ${fold} = ${key} OR (${whole}
        AND cardinality(string_to_array(${fold}, ' ')) = ${words.length}) THEN 0
      WHEN ${whole} THEN 1 ELSE 2 END`

      const probes = sql.join(
        PROBES.map((title) => sql`(${title}::text)`),
        sql`, `
      )

      const { rows } = await db.execute<{
        differing: number
        titles: number
      }>(sql`
      SELECT count(*) FILTER (WHERE (${legacy}) IS DISTINCT FROM
          (${rank.textMatchTierSql(text, query)}))::int AS differing,
        count(*)::int AS titles
      FROM (SELECT column1 AS title FROM (VALUES ${probes}) p
        UNION ALL (SELECT title FROM anime WHERE ${rank.searchContainsSql(sql`title`, query)}
        UNION ALL SELECT title FROM anime_title_synonym
          WHERE ${rank.searchContainsSql(sql`title`, query)} LIMIT 2000)) t`)

      expect(rows[0]?.titles).toBeGreaterThanOrEqual(PROBES.length)
      expect(rows[0]?.differing).toBe(0)
    })
  }
)
