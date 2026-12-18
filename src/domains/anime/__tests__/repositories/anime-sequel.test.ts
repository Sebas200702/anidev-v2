/**
 * The direct sequel of an anime.
 *
 * @module domains/anime/__tests__/repositories/anime-sequel
 */
import { InfraError } from '@shared/errors/app-error'
import { PgDialect } from 'drizzle-orm/pg-core'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const execute = vi.hoisted(() => vi.fn())
vi.mock('@db/client', () => ({ db: { execute } }))

import { animeSequelRepository } from '@anime/repositories/anime-sequel'

const text = () =>
  new PgDialect().sqlToQuery(execute.mock.calls[0]?.[0]).sql as string

beforeEach(() => vi.clearAllMocks())

describe('animeSequelRepository.getDirectSequel', () => {
  it('answers the earliest sequel', async () => {
    execute.mockResolvedValue({ rows: [{ malId: 25777, title: 'Season 2' }] })
    await expect(animeSequelRepository.getDirectSequel(16498)).resolves.toEqual(
      { malId: 25777, title: 'Season 2' }
    )
  })

  it('answers null when nothing continues it', async () => {
    execute.mockResolvedValue({ rows: [] })
    await expect(animeSequelRepository.getDirectSequel(1)).resolves.toBeNull()
  })

  it('follows a link stored on one side only and hides adult titles', async () => {
    execute.mockResolvedValue({ rows: [] })
    await animeSequelRepository.getDirectSequel(1)
    expect(text()).toContain("relation_type = 'Sequel'")
    expect(text()).toContain("relation_type = 'Prequel'")
    expect(text()).toContain('NOT a.is_adult')
  })

  it('joins the first episode so its title and thumbnail id come along', async () => {
    execute.mockResolvedValue({ rows: [] })
    await animeSequelRepository.getDirectSequel(1)
    expect(text()).toContain('LEFT JOIN episode e')
    expect(text()).toContain('e.number = 1')
  })

  it('wraps a database failure', async () => {
    execute.mockImplementation(() => {
      throw new Error('down')
    })
    await expect(
      animeSequelRepository.getDirectSequel(1)
    ).rejects.toBeInstanceOf(InfraError)
  })
})
