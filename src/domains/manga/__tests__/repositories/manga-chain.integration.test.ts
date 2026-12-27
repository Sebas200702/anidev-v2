/**
 * Integration: the sequel / prequel chain is reached from any of its works.
 *
 * @module domains/manga/__tests__/repositories/manga-chain.integration
 * @remarks Opt-in (`RUN_DB_TESTS`). Creates and removes its own works; needs no
 * catalog rows.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Pool as PgPool } from 'pg'

const A = 999_006_111
const B = 999_006_112
const C = 999_006_113
const IDS = [A, B, C]

const enabled = !!process.env.RUN_DB_TESTS

describe.skipIf(!enabled)('manga chain (integration)', () => {
  let repo: typeof import('@manga/repositories/manga-chain')['mangaChainRepository']
  let pool: PgPool

  const cleanup = async () => {
    await pool.query('DELETE FROM manga_relation WHERE manga_id = ANY($1)', [
      IDS,
    ])
    await pool.query('DELETE FROM manga WHERE mal_id = ANY($1)', [IDS])
  }

  const link = (from: number, to: number, type: string) =>
    pool.query(
      `INSERT INTO manga_relation (manga_id, related_manga_id, relation_type)
       VALUES ($1,$2,$3)`,
      [from, to, type]
    )

  const chainOf = async (malId: number) => {
    const { nodes, links } = await repo.getChain(malId)
    return {
      ids: nodes.map((node) => node.malId).sort(),
      links: links.map((l) => `${l.mangaId}>${l.relatedId}`).sort(),
    }
  }

  beforeAll(async () => {
    await import('dotenv/config')
    ;({ mangaChainRepository: repo } = await import(
      '@manga/repositories/manga-chain'
    ))
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    await cleanup()
    for (const id of IDS) {
      await pool.query(
        `INSERT INTO manga (mal_id, type, title, status)
         VALUES ($1,'manga',$2,'finished')`,
        [id, `Zqxw Chain ${id}`]
      )
    }
    await link(A, B, 'Sequel')
    await link(C, B, 'Prequel')
  })

  afterAll(async () => {
    if (!pool) return
    await cleanup()
    await pool.end()
  })

  it('finds every work and link from any of them', async () => {
    for (const id of IDS) {
      await expect(chainOf(id)).resolves.toEqual({
        ids: IDS,
        links: [`${A}>${B}`, `${C}>${B}`],
      })
    }
  })

  it('ends on a cycle', async () => {
    await link(B, A, 'Sequel')
    await expect(chainOf(A)).resolves.toEqual({
      ids: IDS,
      links: [`${A}>${B}`, `${B}>${A}`, `${C}>${B}`],
    })
  })
})
