/**
 * The SQL of the sequel / prequel chain.
 *
 * @module domains/manga/__tests__/repositories/manga-chain
 */
import { PgDialect } from 'drizzle-orm/pg-core'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const execute = vi.hoisted(() => vi.fn())
vi.mock('@db/client', () => ({ db: { execute } }))

import { mangaChainRepository } from '@manga/repositories/manga-chain'

const queries = () =>
  execute.mock.calls.map(
    ([query]) => new PgDialect().sqlToQuery(query).sql as string
  )

beforeEach(() => {
  vi.clearAllMocks()
  execute.mockResolvedValue({ rows: [] })
})

describe('mangaChainRepository.getChain', () => {
  it('walks both directions from the previous row only', async () => {
    await mangaChainRepository.getChain(13)
    for (const text of queries()) {
      expect(text).toContain('CROSS JOIN LATERAL')
      expect(text).toContain('WHERE manga_id = c.id')
      expect(text).toContain('WHERE related_manga_id = c.id')
    }
  })

  it('reads nodes and links by the chain id array', async () => {
    await mangaChainRepository.getChain(13)
    const [nodes, links] = queries()
    expect(nodes).toContain('m.mal_id = ANY(ARRAY(SELECT id FROM chain))')
    expect(nodes).toContain('LEFT JOIN LATERAL')
    expect(links).toContain('r.manga_id = ANY(ARRAY(SELECT id FROM chain))')
  })
})
