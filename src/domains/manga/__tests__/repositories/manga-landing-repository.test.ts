/**
 * Unit tests for the manga landing group queries.
 *
 * @module domains/manga/__tests__/repositories/manga-landing-repository
 */
import { describe, expect, it, vi } from 'vitest'
import type { SQL } from 'drizzle-orm'

vi.mock('@config/env', () => ({
  env: { DATABASE_URL: 'postgres://test:test@localhost:5432/test' },
}))

const execute = vi.hoisted(() => vi.fn(async () => ({ rows: [] })))
vi.mock('@db/client', () => ({ db: { execute } }))

const { mangaLandingRepository: repo } = await import(
  '@manga/repositories/manga-landing'
)
const { PgDialect } = await import('drizzle-orm/pg-core')

const sqlOf = async (method: 'findDemographics' | 'findTypes') => {
  await repo[method]()
  const query = (execute.mock.calls.at(-1) as unknown as [SQL])[0]
  return new PgDialect().sqlToQuery(query).sql.replace(/\s+/g, ' ')
}

const HAS_COVER =
  /EXISTS \(SELECT 1 FROM manga_media mm WHERE mm\.manga_id = (x|manga)\.mal_id AND mm\.media_type = 'cover'\)/g

describe('mangaLandingRepository covers', () => {
  it.each(['findDemographics', 'findTypes'] as const)(
    '%s picks covers only among works that have one',
    async (method) => {
      const sql = await sqlOf(method)
      // Once: only the cover pick, never the counted rows.
      expect(sql.match(HAS_COVER)).toHaveLength(1)
      expect(sql).toContain('count(*)::int AS count')
      expect(sql).toContain('.is_adult')
    }
  )
})

describe('mangaLandingRepository magazines', () => {
  it('names each producer by its magazine title, not its studio', async () => {
    await repo.findMagazines(10)
    const query = (execute.mock.calls.at(-1) as unknown as [SQL])[0]
    const sql = new PgDialect().sqlToQuery(query).sql.replace(/\s+/g, ' ')
    expect(sql).toContain('m.serialization = pt.title')
    expect(sql).toContain('NOT EXISTS ( SELECT 1 FROM producer_title other')
    expect(sql).toContain('count(*)::int AS count')
    expect(sql).toMatch(/ORDER BY g\.readers DESC NULLS LAST, g\.producer_id/)
  })
})

describe('mangaLandingRepository shelf', () => {
  const shelfSql = async () => {
    await repo.findShelf(20)
    const query = (execute.mock.calls.at(-1) as unknown as [SQL])[0]
    return new PgDialect().sqlToQuery(query)
  }

  it('keeps the safety floor and counts no chapters', async () => {
    const { sql, params } = await shelfSql()

    expect(sql).toContain('.is_adult')
    expect(sql).not.toContain('count(DISTINCT')
    expect(params).toContain(20)
  })

  it('picks the first chapter of the language the reader opens by default', async () => {
    const sql = (await shelfSql()).sql.replace(/\s+/g, ' ')

    expect(sql).toContain(
      'GROUP BY c.language ORDER BY count(*) DESC, c.language LIMIT 1'
    )
    expect(sql).toContain('c.language = l.language ORDER BY c.number LIMIT 1')
    expect(sql).not.toContain('OVER (PARTITION BY')
  })
})
