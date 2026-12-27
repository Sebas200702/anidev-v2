import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Pool as PgPool } from 'pg'

const enabled = !!process.env.RUN_DB_TESTS
const SHARED = 999_070_001
const ONLY = 999_070_002
const TWO = 999_070_003
const LATE = 999_070_004
const IDS = [SHARED, ONLY, TWO, LATE]

describe.skipIf(!enabled)('magazine copy', () => {
  let pool: PgPool
  const q = async (text: string, values: unknown[] = []) =>
    (await pool.query(text, values)).rows

  const work = async (manga: number, id: number, serialization: string) => {
    await q(
      'INSERT INTO manga (mal_id, title, serialization) VALUES ($1, $2, $3)',
      [manga, `copy ${manga}`, serialization]
    )
    await q(
      `INSERT INTO manga_producer (manga_id, producer_id, role)
       VALUES ($1, $2, 'serialization')`,
      [manga, id]
    )
  }
  const titled = async (id: number, ...titles: string[]) => {
    await q(
      `INSERT INTO producer (mal_id, established, website, name_native,
       publisher) VALUES ($1, '1979', 'https://co.example', 'native', NULL)`,
      [id]
    )
    for (const title of titles)
      await q(
        `INSERT INTO producer_title (producer_id, type, title)
         VALUES ($1, 'Default', $2)`,
        [id, title]
      )
  }
  const clear = async () => {
    await q('DELETE FROM manga_producer WHERE producer_id = ANY($1)', [IDS])
    await q("DELETE FROM manga WHERE title LIKE 'copy 99907%'")
    await q('DELETE FROM magazine WHERE mal_id = ANY($1)', [IDS])
    await q('DELETE FROM anime_producer WHERE producer_id = ANY($1)', [IDS])
    await q('DELETE FROM anime WHERE mal_id = 999070100')
    await q('DELETE FROM producer WHERE mal_id = ANY($1)', [IDS])
  }
  const copy = async () => {
    const { copyMagazines } = await import('@scripts/copy-magazines')
    return copyMagazines(pool)
  }
  const rows = () =>
    q('SELECT * FROM magazine WHERE mal_id = ANY($1) ORDER BY mal_id', [IDS])

  beforeAll(async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    await clear()
    await titled(SHARED, 'Copy Studio', 'Copy Comic')
    await titled(ONLY, 'Copy Only')
    await titled(TWO, 'Copy Minor', 'Copy Major')
    await work(999_070_010, SHARED, 'Copy Comic')
    await work(999_070_011, ONLY, 'Copy Only')
    await work(999_070_012, TWO, 'Copy Minor')
    await work(999_070_013, TWO, 'Copy Major')
    await work(999_070_014, TWO, 'Copy Major')
    await q("INSERT INTO anime (mal_id, title) VALUES (999070100, 'copy')")
    await q(
      `INSERT INTO anime_producer (anime_id, producer_id, role)
       VALUES (999070100, $1, 'studio')`,
      [SHARED]
    )
    await q(
      `INSERT INTO producer_fact (producer_id, kind, value, source)
       VALUES ($1, 'alias', 'Studio alias', 't'), ($2, 'alias', 'Mag alias', 't')`,
      [SHARED, ONLY]
    )
    await copy()
  })

  afterAll(async () => {
    await clear()
    await pool.end()
  })

  it('names each magazine by its commonest serialization title', async () => {
    expect((await rows()).map((r) => r.name)).toEqual([
      'Copy Comic',
      'Copy Only',
      'Copy Major',
    ])
  })

  it('copies no company data', async () => {
    const [shared, only] = await rows()
    expect(shared).toMatchObject({
      established: null,
      website: null,
      about: null,
      name_native: null,
    })
    expect(only).toMatchObject({ name_native: 'native', established: null })
    expect(
      await q(
        'SELECT magazine_id, value FROM magazine_fact WHERE magazine_id = ANY($1)',
        [IDS]
      )
    ).toEqual([{ magazine_id: ONLY, value: 'Mag alias' }])
  })

  it('adds later rows on a second run and keeps written values', async () => {
    await q("UPDATE magazine SET name = 'Renamed' WHERE mal_id = $1", [ONLY])
    await titled(LATE, 'Copy Late')
    await work(999_070_015, LATE, 'Copy Late')
    const counts = await copy()
    expect(counts.inserted).toBe(1)
    expect((await rows()).map((r) => r.name)).toEqual([
      'Copy Comic',
      'Renamed',
      'Copy Major',
      'Copy Late',
    ])
  })
})
