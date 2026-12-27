import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Pool as PgPool } from 'pg'

const enabled = !!process.env.RUN_DB_TESTS
/** Company title "Qzx Japan" on the number of the magazine "Qzx Lovely". */
const SHARED = 999_071_001
const OWNER = 999_071_002
const OTHER = 999_071_003
const IDS = [SHARED, OWNER, OTHER]
const [BOTH, THREE, UNMATCHED, ALONE] = [
  999_071_010, 999_071_011, 999_071_012, 999_071_013,
]

describe.skipIf(!enabled)('magazine readers', () => {
  let pool: PgPool
  const q = (text: string, values: unknown[] = []) => pool.query(text, values)

  const clear = async () => {
    await q('DELETE FROM manga_producer WHERE producer_id = ANY($1)', [IDS])
    await q("DELETE FROM manga WHERE title LIKE 'read 99907%'")
    await q('DELETE FROM magazine WHERE mal_id = ANY($1)', [IDS])
    await q('DELETE FROM producer WHERE mal_id = ANY($1)', [IDS])
  }
  const magazineRow = async (id: number, name: string, ...titles: string[]) => {
    await q('INSERT INTO producer (mal_id) VALUES ($1)', [id])
    for (const title of titles)
      await q(
        `INSERT INTO producer_title (producer_id, type, title)
         VALUES ($1, 'Default', $2)`,
        [id, title]
      )
    await q('INSERT INTO magazine (mal_id, name) VALUES ($1, $2)', [id, name])
  }
  const work = async (id: number, serialization: string, ids: number[]) => {
    await q(
      'INSERT INTO manga (mal_id, title, serialization) VALUES ($1, $2, $3)',
      [id, `read ${id}`, serialization]
    )
    for (const producer of ids)
      await q(
        `INSERT INTO manga_producer (manga_id, producer_id, role)
         VALUES ($1, $2, 'serialization')`,
        [id, producer]
      )
  }

  beforeAll(async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    await clear()
    await magazineRow(SHARED, 'Qzx Lovely', 'Qzx Japan', 'Qzx Lovely')
    await magazineRow(OWNER, 'Qzx Japan', 'Qzx Japan')
    await magazineRow(OTHER, 'Qzx Other', 'Qzx Other')
    await work(BOTH, 'Qzx Japan', [SHARED, OWNER])
    await work(THREE, 'Qzx Japan', [SHARED, OWNER, OTHER])
    await work(UNMATCHED, 'Qzx Nowhere', [SHARED, OWNER])
    await work(ALONE, 'Qzx Japan', [SHARED])
  })

  afterAll(async () => {
    await clear()
    await pool.end()
  })

  const namesOf = async (mangaId: number) => {
    const { mangaDetailsRepository } = await import(
      '@manga/repositories/manga-details'
    )
    const rows = await mangaDetailsRepository.getPublishers(mangaId)
    return rows.map((row) => row.name).sort()
  }
  const search = async (query: string) => {
    const { searchProducersRepository } = await import(
      '@search/repositories/search-producers'
    )
    const rows = await searchProducersRepository.getMagazines({
      query,
      page: 1,
      limit: 10,
      sort: 'relevance',
    } as never)
    return rows.map((row) => `${row.malId}:${row.name}`).sort()
  }

  it('hides the credit that contradicts the serialization', async () => {
    expect(await namesOf(BOTH)).toEqual(['Qzx Japan'])
    expect(await namesOf(THREE)).toEqual(['Qzx Japan', 'Qzx Other'])
  })

  it('keeps every credit without a match', async () => {
    expect(await namesOf(UNMATCHED)).toEqual(['Qzx Japan', 'Qzx Lovely'])
    expect(await namesOf(ALONE)).toEqual(['Qzx Lovely'])
  })

  it('leaves an old title to the magazine that owns the name', async () => {
    expect(await search('Qzx Japan')).toEqual([`${OWNER}:Qzx Japan`])
  })

  it('keeps an old title nobody owns, under the new name', async () => {
    await q("UPDATE magazine SET name = 'Qzx Renamed' WHERE mal_id = $1", [
      OTHER,
    ])
    const renamed = [`${OTHER}:Qzx Renamed`]
    expect(await search('Qzx Renamed')).toEqual(renamed)
    expect(await search('Qzx Other')).toEqual(renamed)
    expect(await search('Qzx Lovely')).toEqual([`${SHARED}:Qzx Lovely`])
  })
})
