/**
 * The direct sequel of a manga.
 *
 * @module domains/manga/__tests__/repositories/manga-sequel
 */
import { InfraError } from '@shared/errors/app-error'
import { PgDialect } from 'drizzle-orm/pg-core'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const execute = vi.hoisted(() => vi.fn())
vi.mock('@db/client', () => ({ db: { execute } }))

import { mangaSequelRepository } from '@manga/repositories/manga-sequel'

const text = () =>
  new PgDialect().sqlToQuery(execute.mock.calls[0]?.[0]).sql as string

beforeEach(() => vi.clearAllMocks())

describe('mangaSequelRepository.getDirectSequel', () => {
  it('answers the earliest sequel', async () => {
    execute.mockResolvedValue({ rows: [{ malId: 3, title: 'Berserk 2' }] })
    await expect(mangaSequelRepository.getDirectSequel(2)).resolves.toEqual({
      malId: 3,
      title: 'Berserk 2',
    })
  })

  it('answers null when nothing continues it', async () => {
    execute.mockResolvedValue({ rows: [] })
    await expect(mangaSequelRepository.getDirectSequel(1)).resolves.toBeNull()
  })

  it('follows a link stored on one side only and hides adult titles', async () => {
    execute.mockResolvedValue({ rows: [] })
    await mangaSequelRepository.getDirectSequel(1)
    expect(text()).toContain("relation_type = 'Sequel'")
    expect(text()).toContain("relation_type = 'Prequel'")
    expect(text()).toContain('NOT m.is_adult')
  })

  it('wraps a database failure', async () => {
    execute.mockImplementation(() => {
      throw new Error('down')
    })
    await expect(
      mangaSequelRepository.getDirectSequel(1)
    ).rejects.toBeInstanceOf(InfraError)
  })
})
